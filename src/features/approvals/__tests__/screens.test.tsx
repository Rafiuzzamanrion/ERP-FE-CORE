import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/lib/toast";
import { failure, mockApi, pageOf } from "@/test/api";
import { sessionFixture } from "@/test/fixtures";
import { setAddress } from "@/test/navigation";
import { renderWithProviders } from "@/test/render";

import { ApprovalSettingsScreen } from "../components/approval-settings-screen";
import { ApprovalsScreen } from "../components/approvals-screen";
import type { RequestDetail, Workflow } from "../types/approvals.types";

vi.mock("@/lib/toast", { spy: true });
vi.mock("next/navigation", () => import("@/test/navigation"));

const person = (id: string, name: string) => ({ id, name });
const request: RequestDetail = {
  id: "r1",
  subject_type: "hrm.lifecycle.promotion",
  subject_name: "Promotion",
  subject_id: "a1",
  summary: "Promotion of Rahim Sample (EMP-1)",
  status: "pending",
  requested_by: person("u5", "Olga Officer"),
  current_position: 2,
  step_count: 2,
  created_at: "2026-12-29T06:00:00Z",
  decided_at: null,
  employee_id: "e1",
  facts: [
    { key: "designation", kind: "text", before: "Officer", value: "Manager" },
    { key: "grade", kind: "text", before: null, value: "G2" },
    { key: "effective_from", kind: "date", before: null, value: "2027-01-01" },
  ],
  steps: [
    {
      position: 1,
      approver_kind: "line_manager",
      line_level: 1,
      role_name: null,
      mode: "any_one",
      state: "done",
      decisions: [
        {
          person: person("u2", "Lina Manager"),
          on_behalf_of: null,
          status: "approved",
          comment: "Well earned",
          decided_at: "2026-12-29T07:00:00Z",
        },
      ],
    },
    {
      position: 2,
      approver_kind: "role",
      line_level: null,
      role_name: "HR manager",
      mode: "any_one",
      state: "current",
      decisions: [
        {
          person: person("u1", "Rahim Uddin"),
          on_behalf_of: null,
          status: "open",
          comment: "",
          decided_at: null,
        },
      ],
    },
  ],
  my_task_id: "t1",
  can_withdraw: false,
};
const task = {
  id: "t1",
  request,
  on_behalf_of: null,
  is_escalated: false,
  created_at: "2026-12-29T07:00:00Z",
};
const own = {
  "approvals.task.decide": "own",
  "approvals.request.read": "own",
  "approvals.delegation.manage": "own",
} as const;
const session = sessionFixture({ permissions: own });
const base = {
  "get /approvals/tasks": pageOf([task]),
  "get /approvals/tasks/count": 1,
  "get /approvals/delegations": [],
  "get /approvals/requests/r1": request,
  "get /approvals/requests": pageOf([{ ...request, my_task_id: null }]),
  "get /approvals/subject-types": [
    { code: request.subject_type, name: "Promotion", module: "hrm" },
  ],
  "get /approvals/people": pageOf([person("u9", "Karim Helper")]),
};

beforeEach(() => {
  vi.clearAllMocks();
  setAddress("/app/approvals");
});

describe("Waiting for me", () => {
  it("shows the facts and the steps, and approves", async () => {
    const calls = mockApi({
      ...base,
      "post /approvals/tasks/t1/decide": null,
    });
    const { user } = renderWithProviders(<ApprovalsScreen />, { session });
    expect(
      await screen.findByRole("tab", { name: "Waiting for me 1" })
    ).toBeVisible();
    await user.click(
      await screen.findByRole("button", { name: request.summary })
    );
    const sheet = await screen.findByRole("dialog");
    expect(await within(sheet).findByText("Officer → Manager")).toBeVisible();
    expect(within(sheet).getByText("none → G2")).toBeVisible();
    expect(within(sheet).getByText("01 Jan 2027")).toBeVisible();
    expect(within(sheet).getByText("Well earned")).toBeVisible();
    expect(
      within(sheet).getByText("HR manager").closest("[aria-current]")
    ).not.toBeNull();
    await user.click(within(sheet).getByRole("button", { name: "Approve" }));
    await vi.waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Approved")
    );
    expect(calls.of("post /approvals/tasks/t1/decide")[0]?.body).toEqual({
      approve: true,
      comment: "",
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("does not reject without a comment", async () => {
    const calls = mockApi({ ...base, "post /approvals/tasks/t1/decide": null });
    const { user } = renderWithProviders(<ApprovalsScreen />, { session });
    await user.click(
      await screen.findByRole("button", { name: request.summary })
    );
    await user.click(await screen.findByRole("button", { name: "Reject" }));
    expect(await screen.findByText("Say why you reject it")).toBeVisible();
    expect(calls.of("post /approvals/tasks/t1/decide")).toHaveLength(0);
    await user.type(screen.getByLabelText("Comment"), "Too early");
    await user.click(screen.getByRole("button", { name: "Reject" }));
    await vi.waitFor(() =>
      expect(calls.of("post /approvals/tasks/t1/decide")[0]?.body).toEqual({
        approve: false,
        comment: "Too early",
      })
    );
  });

  it("says when somebody else was faster", async () => {
    mockApi({
      ...base,
      "post /approvals/tasks/t1/decide": failure("APPROVAL_CLOSED"),
    });
    const { user } = renderWithProviders(<ApprovalsScreen />, { session });
    await user.click(
      await screen.findByRole("button", { name: request.summary })
    );
    await user.click(await screen.findByRole("button", { name: "Approve" }));
    await vi.waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("This has been decided already.")
    );
  });

  it("tells a delegate for whom they approve", async () => {
    mockApi({
      ...base,
      "get /approvals/delegations": [
        {
          id: "d1",
          user: person("u2", "Lina Manager"),
          delegate: person("u1", "Rahim Uddin"),
          starts_on: "2026-12-28",
          ends_on: "2027-01-05",
          subject_types: [],
          reason: "",
          is_active: true,
        },
      ],
    });
    renderWithProviders(<ApprovalsScreen />, { session });
    expect(
      await screen.findByText("You approve for Lina Manager until 05 Jan 2027.")
    ).toBeVisible();
  });
});

describe("Requested by me", () => {
  it("withdraws after a question", async () => {
    const calls = mockApi({
      ...base,
      "get /approvals/requests/r1": {
        ...request,
        my_task_id: null,
        can_withdraw: true,
      },
      "post /approvals/requests/r1/withdraw": null,
    });
    const { user } = renderWithProviders(<ApprovalsScreen tab="requested" />, {
      session,
    });
    await user.click(
      await screen.findByRole("button", { name: request.summary })
    );
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    await user.click(
      await screen.findByRole("button", { name: "Withdraw request" })
    );
    const question = await screen.findByRole("alertdialog");
    await user.click(
      within(question).getByRole("button", { name: "Withdraw request" })
    );
    await vi.waitFor(() =>
      expect(calls.of("post /approvals/requests/r1/withdraw")).toHaveLength(1)
    );
  });
});

describe("Delegations", () => {
  it("only administrators choose for whom", async () => {
    mockApi(base);
    const { user, unmount } = renderWithProviders(
      <ApprovalsScreen tab="delegations" />,
      { session }
    );
    await user.click(
      await screen.findByRole("button", { name: "Let somebody approve" })
    );
    expect(
      await screen.findByRole("combobox", { name: /Approves instead/ })
    ).toBeVisible();
    expect(screen.queryByRole("combobox", { name: /Instead of/ })).toBeNull();
    unmount();
    mockApi(base);
    const admin = renderWithProviders(<ApprovalsScreen tab="delegations" />, {
      session: sessionFixture({
        permissions: { ...own, "approvals.delegation.manage": "all" },
      }),
    });
    await admin.user.click(
      await screen.findByRole("button", { name: "Let somebody approve" })
    );
    expect(
      await screen.findByRole("combobox", { name: /Instead of/ })
    ).toBeVisible();
  });
});

describe("Approval settings", () => {
  const workflow: Workflow = {
    id: "w1",
    subject_type: request.subject_type,
    name: "Standard",
    active: true,
    priority: 0,
    is_default: true,
    conditions: {
      department_ids: [],
      branch_ids: [],
      legal_entity_ids: [],
      subtypes: [],
      amount_min: null,
      amount_max: null,
    },
    steps: [
      {
        position: 1,
        approver_kind: "line_manager",
        line_level: 1,
        approver_ref: null,
        approver_name: null,
        mode: "any_one",
        escalate_after_hours: null,
        escalate_to: null,
        escalate_to_ref: null,
        escalate_to_name: null,
      },
    ],
  };
  const settings = {
    ...base,
    "get /approvals/workflows": [workflow],
    "get /approvals/settings": {
      reminder_hours: 24,
      escalation_hours: 48,
      email_notifications: false,
    },
    "get /roles": [{ id: "role1", name: "HR manager" }],
    "get /hrm/employees": pageOf([
      { id: "e1", name: "Rahim Sample", employee_code: "EMP-1" },
    ]),
    "get /hrm/departments": pageOf([]),
    "get /hrm/branches": pageOf([]),
    "get /hrm/legal-entities": pageOf([]),
  };

  it("adds a workflow whose steps can change places", async () => {
    const calls = mockApi({
      ...settings,
      "post /approvals/workflows": workflow,
    });
    const { user } = renderWithProviders(<ApprovalSettingsScreen />, {
      session,
    });
    await user.click(
      await screen.findByRole("button", { name: "New workflow" })
    );
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/^Name/), "Sales");
    await user.click(within(dialog).getByRole("button", { name: "Add step" }));
    const kinds = within(dialog).getAllByRole("combobox", {
      name: /Who approves/,
    });
    await user.click(kinds[1] as HTMLElement);
    await user.click(
      await screen.findByRole("option", { name: "Head of department" })
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Move step 2 up" })
    );
    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    await vi.waitFor(() =>
      expect(calls.of("post /approvals/workflows")).toHaveLength(1)
    );
    expect(calls.of("post /approvals/workflows")[0]?.body).toMatchObject({
      name: "Sales",
      subject_type: request.subject_type,
      steps: [
        { approver_kind: "department_head", line_level: null },
        { approver_kind: "line_manager", line_level: 1 },
      ],
    });
  });

  it("keeps the default without conditions", async () => {
    mockApi(settings);
    const { user } = renderWithProviders(<ApprovalSettingsScreen />, {
      session,
    });
    await user.click(await screen.findByRole("button", { name: "Actions" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Edit workflow" })
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByText("Conditions")).toBeNull();
    expect(within(dialog).queryByRole("switch")).toBeNull();
  });

  it("shows who a request would go to", async () => {
    mockApi({
      ...settings,
      "post /approvals/workflows/test": {
        workflow_id: "w1",
        workflow_name: "Standard",
        steps: [
          { position: 1, mode: "any_one", people: [person("u2", "Lina M")] },
        ],
      },
    });
    const { user } = renderWithProviders(<ApprovalSettingsScreen />, {
      session,
    });
    await user.click(await screen.findByRole("combobox", { name: /Employee/ }));
    await user.click(await screen.findByRole("option", { name: /Rahim/ }));
    await user.click(screen.getByRole("button", { name: "Test" }));
    expect(await screen.findByText("Uses Standard")).toBeVisible();
    expect(screen.getByText("Lina M")).toBeVisible();
  });
});
