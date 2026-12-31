import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { saveFile } from "@/lib/save-file";
import { toast } from "@/lib/toast";
import { failure, mockApi, pageOf } from "@/test/api";
import { sessionFixture } from "@/test/fixtures";
import { router, setAddress } from "@/test/navigation";
import { renderWithProviders } from "@/test/render";

import { ChangesTab } from "../components/changes-tab";
import { EmployeeLayout } from "../components/employee-layout";
import { HrmSettingsScreen } from "../components/hrm-settings-screen";
import { ImportScreen, ImportStartScreen } from "../components/import-screens";
import { LifecycleScreen } from "../components/lifecycle-screen";
import type {
  DueRow,
  EmployeeImport,
  LifecycleAction,
} from "../types/hrm.types";

vi.mock("@/lib/toast", { spy: true });
vi.mock("next/navigation", () => import("@/test/navigation"));
vi.mock("@/lib/save-file", () => ({ saveFile: vi.fn() }));

const ref = (id: string, name = id) => ({ id, name });
const person = {
  id: "e1",
  name: "Rahim Sample",
  employee_code: "EMP-1",
  photo_url: null,
};
const employee = {
  ...person,
  status: "probation",
  probation_end_date: "2026-12-31",
  contract_end_date: null,
  can_delete: false,
  job: {
    legal_entity: ref("acme"),
    branch: ref("dhaka"),
    department: ref("sales", "Sales"),
    designation: ref("officer", "Officer"),
    grade: null,
    cost_centre: null,
    manager: null,
    employment_type: "probation",
  },
};
const action: LifecycleAction = {
  id: "a1",
  employee: person,
  type: "promotion",
  status: "pending_approval",
  effective_from: "2026-12-01",
  is_back_dated: true,
  changes: [
    { key: "designation", kind: "text", before: "Officer", value: "Manager" },
  ],
  reason: "Good work",
  note: "",
  document_id: null,
  approval_request_id: "r1",
  applied_at: null,
  problem: null,
  created_at: "2026-12-29T06:00:00Z",
  created_by: "Olga Officer",
  can_cancel: true,
};
const all = {
  "hrm.employee.read": "all",
  "hrm.lifecycle.read": "all",
  "hrm.lifecycle.request": "all",
  "hrm.org.read": "all",
  "hrm.employee.import": "all",
} as const;
const session = sessionFixture({ permissions: all });
const org = {
  "get /hrm/departments": pageOf([ref("sales", "Sales")]),
  "get /hrm/designations": pageOf([
    ref("officer", "Officer"),
    ref("manager", "Manager"),
  ]),
  "get /hrm/grades": pageOf([]),
  "get /hrm/employees/e1": employee,
  "get /approvals/requests/r1": {
    id: "r1",
    facts: [],
    steps: [
      {
        position: 1,
        approver_kind: "line_manager",
        line_level: 1,
        role_name: null,
        mode: "any_one",
        state: "current",
        decisions: [],
      },
    ],
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  setAddress("/app/hrm");
});

describe("Actions of an employee", () => {
  it("sends a back-dated promotion after a warning", async () => {
    const calls = mockApi({
      ...org,
      "post /hrm/employees/e1/lifecycle": action,
    });
    const { user } = renderWithProviders(
      <EmployeeLayout employeeId="e1">x</EmployeeLayout>,
      { session }
    );
    await user.click(await screen.findByRole("button", { name: "Actions" }));
    expect(
      screen.queryByRole("menuitem", { name: "Contract renewal" })
    ).toBeNull();
    await user.click(
      await screen.findByRole("menuitem", { name: "Promotion" })
    );
    const dialog = await screen.findByRole("dialog");
    const now = within(dialog).getByRole("heading", { name: "Now" })
      .parentElement as HTMLElement;
    expect(within(now).getByText("Officer")).toBeVisible();
    await user.click(within(dialog).getByRole("combobox", { name: /Desig/ }));
    await user.click(await screen.findByRole("option", { name: "Manager" }));
    await user.click(within(dialog).getByLabelText(/^From/));
    await user.click(
      await screen.findByRole("button", { name: /previous month/i })
    );
    const days = await screen.findAllByRole("gridcell", { name: "15" });
    await user.click(within(days[0] as HTMLElement).getByRole("button"));
    expect(await within(dialog).findByText(/Payroll of past/)).toBeVisible();
    await user.type(within(dialog).getByLabelText(/^Reason/), "Good work");
    await user.click(
      within(dialog).getByRole("button", { name: "Send for approval" })
    );
    await vi.waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Sent for approval")
    );
    expect(calls.of("post /hrm/employees/e1/lifecycle")[0]?.body).toMatchObject(
      {
        type: "promotion",
        changes: { designation_id: "manager" },
        reason: "Good work",
      }
    );
  });

  it("has no button and no tab without the rights", async () => {
    mockApi(org);
    renderWithProviders(<EmployeeLayout employeeId="e1">x</EmployeeLayout>, {
      session: sessionFixture({ permissions: { "hrm.employee.read": "own" } }),
    });
    expect(await screen.findByRole("tab", { name: "Overview" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Actions" })).toBeNull();
    expect(screen.queryByRole("tab", { name: "Changes" })).toBeNull();
  });
});

describe("Changes tab", () => {
  it("shows the change, its steps and why it was not applied", async () => {
    mockApi({
      ...org,
      "get /hrm/employees/e1/lifecycle": [
        { ...action, status: "approved", problem: "REPORTING_LOOP" },
      ],
    });
    renderWithProviders(<ChangesTab employeeId="e1" />, { session });
    expect(await screen.findByText("Officer → Manager")).toBeVisible();
    expect(screen.getByText("Back-dated")).toBeVisible();
    expect(await screen.findByText("Line manager")).toBeVisible();
    expect(screen.getByText(/could not be applied/)).toBeVisible();
  });
});

describe("Lifecycle page", () => {
  const due: DueRow = {
    employee: person,
    kind: "confirmation",
    due_on: "2026-12-31",
    days_left: 1,
    department: "Sales",
    is_requested: false,
  };

  it("starts a confirmation, but not twice", async () => {
    mockApi({
      ...org,
      "get /hrm/lifecycle/due": pageOf([
        due,
        { ...due, kind: "contract", days_left: -2, is_requested: true },
      ]),
    });
    const { user } = renderWithProviders(<LifecycleScreen tab="due" />, {
      session,
    });
    expect(await screen.findByText("2 days late")).toBeVisible();
    expect(screen.getByText("Requested")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Start renewal" })).toBeNull();
    await user.click(
      screen.getByRole("button", { name: "Start confirmation" })
    );
    const dialog = await screen.findByRole("dialog", { name: "Confirmation" });
    expect(
      await within(dialog).findByRole("combobox", { name: /Employment type/ })
    ).toHaveTextContent("Permanent");
  });

  it("lists by status and cancels", async () => {
    const calls = mockApi({
      ...org,
      "get /hrm/lifecycle": pageOf([action]),
      "post /hrm/lifecycle/a1/cancel": null,
    });
    const { user } = renderWithProviders(<LifecycleScreen tab="pending" />, {
      session,
    });
    expect(await screen.findByText("Officer → Manager")).toBeVisible();
    expect(calls.of("get /hrm/lifecycle")[0]?.query.status).toBe(
      "pending_approval"
    );
    await user.click(screen.getByRole("button", { name: "Actions" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Cancel change" })
    );
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Cancel change",
      })
    );
    await vi.waitFor(() =>
      expect(calls.of("post /hrm/lifecycle/a1/cancel")).toHaveLength(1)
    );
  });
});

describe("Probation settings", () => {
  it("keeps the other settings when it saves", async () => {
    const settings = {
      employee_code_pattern: "EMP-{seq:04}",
      email_document_reminders: true,
      next_employee_code: "EMP-0001",
      document_max_bytes: 1,
      probation_months: 6,
      probation_extension_months: 3,
      confirmation_reminder_days: [30, 7],
      contract_reminder_days: [60, 30],
    };
    const calls = mockApi({
      "get /hrm/settings": settings,
      "put /hrm/settings": settings,
    });
    const { user } = renderWithProviders(
      <HrmSettingsScreen tab="probation" />,
      {
        session,
      }
    );
    const months = await screen.findByLabelText(/Months of probation/);
    expect(screen.getAllByText(/Statutory value, unverified/)).toHaveLength(2);
    await user.clear(months);
    await user.type(months, "3");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await vi.waitFor(() =>
      expect(calls.of("put /hrm/settings")[0]?.body).toEqual({
        employee_code_pattern: "EMP-{seq:04}",
        email_document_reminders: true,
        probation_months: 3,
        probation_extension_months: 3,
        confirmation_reminder_days: [30, 7],
        contract_reminder_days: [60, 30],
      })
    );
  });
});

describe("Import", () => {
  // Vitest cannot send a file of jsdom.
  beforeEach(() => {
    vi.spyOn(FormData.prototype, "append").mockImplementation(() => undefined);
  });
  const row: EmployeeImport = {
    id: "i1",
    file_name: "people.xlsx",
    status: "validated",
    total_rows: 5,
    valid_rows: 3,
    error_rows: 2,
    warning_rows: 1,
    checked_at: "2026-12-30T06:00:00Z",
    problem: null,
    has_file: true,
    can_start: true,
    created_at: "2026-12-30T06:00:00Z",
    created_by: "Olga Officer",
    finished_at: null,
  };
  const messages = pageOf([
    {
      row: 3,
      employee_code: null,
      messages: [
        { level: "error", column: "contact.phone", message: "Not a number" },
        { level: "warning", column: "custom.size", message: "Unusual" },
      ],
    },
  ]);
  const sheet = () =>
    new File(["x"], "people.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

  it("uploads a file and goes to its check", async () => {
    mockApi({ "get /hrm/imports": pageOf([]), "post /hrm/imports": row });
    const { user } = renderWithProviders(<ImportStartScreen />, { session });
    await user.upload(await screen.findByLabelText("File"), sheet());
    await user.click(screen.getByRole("button", { name: "Upload and check" }));
    await vi.waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/app/hrm/employees/import/i1")
    );
  });

  it("names the columns that do not fit", async () => {
    const answer = Response.json(
      {
        success: false,
        code: "IMPORT_COLUMNS",
        message: "",
        errors: [
          { field: "missing", message: "Branch" },
          { field: "unknown", message: "Shoe size" },
        ],
      },
      { status: 422 }
    );
    mockApi({ "get /hrm/imports": pageOf([]), "post /hrm/imports": answer });
    const { user } = renderWithProviders(<ImportStartScreen />, { session });
    await user.upload(await screen.findByLabelText("File"), sheet());
    await user.click(screen.getByRole("button", { name: "Upload and check" }));
    expect(
      await screen.findByText(/Missing: Branch Not in the template: Shoe size/)
    ).toBeVisible();
  });

  it("shows the messages and imports after a question", async () => {
    const calls = mockApi({
      "get /hrm/imports/i1": row,
      "get /hrm/imports/i1/rows": messages,
      "post /hrm/imports/i1/start": { ...row, status: "importing" },
      "get /hrm/imports/i1/errors": new Response("file"),
    });
    const { user } = renderWithProviders(<ImportScreen importId="i1" />, {
      session,
    });
    expect(await screen.findByText("Emergency contact: phone")).toBeVisible();
    expect(screen.getByText("size")).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Download rows with errors" })
    );
    await vi.waitFor(() => expect(saveFile).toHaveBeenCalled());
    await user.click(screen.getByRole("button", { name: "Import valid rows" }));
    const question = await screen.findByRole("alertdialog", {
      name: "Import 3 employees?",
    });
    await user.click(
      within(question).getByRole("button", { name: "Import valid rows" })
    );
    await vi.waitFor(() =>
      expect(calls.of("post /hrm/imports/i1/start")).toHaveLength(1)
    );
  });

  it("cannot import after an old check", async () => {
    mockApi({
      "get /hrm/imports/i1": { ...row, can_start: false },
      "get /hrm/imports/i1/rows": pageOf([]),
      "post /hrm/imports/i1/check": failure("IMPORT_FILE_GONE"),
    });
    const { user } = renderWithProviders(<ImportScreen importId="i1" />, {
      session,
    });
    expect(
      await screen.findByRole("button", { name: "Import valid rows" })
    ).toBeDisabled();
    expect(screen.getByText(/check is too old/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Check again" }));
    await vi.waitFor(() => expect(toast.error).toHaveBeenCalled());
  });

  it("is closed without the right", () => {
    renderWithProviders(<ImportStartScreen />, {
      session: sessionFixture({ permissions: {} }),
    });
    expect(screen.getByText("You cannot import employees")).toBeVisible();
  });
});
