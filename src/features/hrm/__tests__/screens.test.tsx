import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/lib/toast";
import { failure, mockApi, pageOf } from "@/test/api";
import { sessionFixture } from "@/test/fixtures";
import { renderWithProviders } from "@/test/render";

import { EmployeeLayout } from "../components/employee-layout";
import { EmployeeTab } from "../components/employee-tabs";
import { EmployeesScreen } from "../components/employees-screen";
import { HrmSettingsScreen } from "../components/hrm-settings-screen";
import { NewEmployeeForm } from "../components/new-employee-form";
import { OrganizationScreen } from "../components/organization-screen";
import type {
  Employee,
  EmployeeDocument,
  Job,
  JobRow,
  OrgUnit,
} from "../types/hrm.types";

vi.mock("@/lib/toast", { spy: true });
vi.mock("next/navigation", () => import("@/test/navigation"));
vi.mock("@/lib/save-file", () => ({ saveFile: vi.fn() }));

const ref = (name: string) => ({ id: name.toLowerCase(), name });

const job: Job = {
  id: "j1",
  effective_from: "2024-01-01",
  effective_to: null,
  legal_entity: ref("Acme"),
  branch: ref("Dhaka"),
  department: ref("Sales"),
  designation: ref("Officer"),
  grade: null,
  cost_centre: null,
  manager: null,
  employment_type: "permanent",
  reason: "hire",
  note: "",
};

const rahim: Employee = {
  id: "e1",
  employee_code: "EMP-1",
  name: "Rahim Sample",
  photo_url: null,
  work_email: "rahim@example.com",
  phone: null,
  status: "active",
  join_date: "2024-01-01",
  job,
  nid: "•••• 1234",
  tin: null,
  passport_number: null,
  user_id: null,
  first_name: "Rahim",
  last_name: "Sample",
  name_bn: null,
  personal_email: null,
  alternate_phone: null,
  date_of_birth: null,
  gender: null,
  marital_status: null,
  blood_group: null,
  festival_group: null,
  present_address: null,
  permanent_address: null,
  contract_end_date: null,
  probation_end_date: null,
  custom: { size: "XL" },
  can_delete: false,
  created_at: "2026-01-01T00:00:00Z",
};

const unit = (name: string, extra: Partial<OrgUnit> = {}): OrgUnit => ({
  ...ref(name),
  code: name.slice(0, 3).toUpperCase(),
  archived_at: null,
  employee_count: 0,
  ...extra,
});

const HR = {
  "hrm.org.read": "all",
  "hrm.org.manage": "all",
  "hrm.employee.read": "all",
  "hrm.employee.create": "all",
  "hrm.employee.update": "all",
  "hrm.employee.sensitive.read": "all",
  "hrm.document.read": "all",
  "hrm.document.manage": "all",
  "hrm.settings.manage": "all",
} as const;

const as = (permissions: Partial<typeof HR>) => ({
  session: sessionFixture({ modules: ["hrm"], permissions }),
});

const ORG = {
  "GET /hrm/legal-entities": pageOf([unit("Acme")]),
  "GET /hrm/branches": pageOf([unit("Dhaka")]),
  "GET /hrm/departments": pageOf([unit("Sales")]),
  "GET /hrm/designations": pageOf([unit("Officer", { code: undefined })]),
  "GET /hrm/grades": pageOf([]),
  "GET /hrm/cost-centres": pageOf([]),
  "GET /hrm/employees": pageOf([rahim]),
};

const field = {
  id: "f1",
  key: "size",
  label: "Shirt size",
  type: "select",
  options: ["M", "XL"],
  required: false,
  section: "Uniform",
  sort: 0,
  archived_at: null,
};

const type = {
  id: "t1",
  name: "Passport",
  requires_number: true,
  requires_expiry: true,
  reminder_days: [30, 7, 0],
  archived_at: null,
};

beforeEach(() => vi.clearAllMocks());

describe("organization", () => {
  it("adds a cost centre, and marks a code that is taken", async () => {
    const calls = mockApi({
      ...ORG,
      "POST /hrm/cost-centres": HttpResponse.json(
        {
          success: false,
          code: "ALREADY_EXISTS",
          message: "Taken",
          errors: [{ field: "code", message: "Taken" }],
          request_id: "r",
        },
        { status: 409 }
      ),
    });
    const { user } = renderWithProviders(
      <OrganizationScreen tab="cost-centres" />,
      as(HR)
    );
    await user.click(screen.getByRole("button", { name: "Add cost centre" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.type(dialog.getByLabelText(/^Name/), "Marketing");
    await user.type(dialog.getByLabelText(/^Code/), "MKT");
    await user.click(dialog.getByRole("button", { name: "Add" }));
    expect(
      await dialog.findByText("Another record already uses this.")
    ).toBeVisible();
    expect(calls.of("POST /hrm/cost-centres")[0]?.body).toEqual({
      name: "Marketing",
      code: "MKT",
    });
  });

  it("says what still uses a branch", async () => {
    mockApi({
      ...ORG,
      "POST /hrm/branches/dhaka/archive": HttpResponse.json(
        {
          success: false,
          code: "IN_USE",
          message: "In use",
          errors: [{ field: "employees", message: "2" }],
          request_id: "r",
        },
        { status: 409 }
      ),
    });
    const { user } = renderWithProviders(
      <OrganizationScreen tab="branches" />,
      as(HR)
    );
    const row = within(await screen.findByRole("row", { name: /Dhaka/ }));
    await user.click(row.getByRole("button"));
    await user.click(await screen.findByRole("menuitem", { name: "Archive" }));
    await user.click(await screen.findByRole("button", { name: "Archive" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Dhaka is still in use: 2 employees."
      )
    );
  });

  it("shows departments below each other, and does not offer to move one below itself", async () => {
    const node = (name: string, parent_id: string | null) => ({
      ...ref(name),
      code: name,
      parent_id,
      head: null,
      employee_count: 3,
    });
    const calls = mockApi({
      ...ORG,
      "GET /hrm/departments/tree": [
        node("Sales", null),
        node("Export", "sales"),
        node("Finance", null),
      ],
      "PUT /hrm/departments/sales": unit("Sales"),
    });
    const { user } = renderWithProviders(
      <OrganizationScreen tab="departments" />,
      as(HR)
    );
    await user.click(
      await screen.findByRole("button", { name: "Actions for Sales" })
    );
    await user.click(await screen.findByRole("menuitem", { name: /Move/ }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.click(dialog.getByRole("combobox"));
    const choices = (await screen.findAllByRole("option")).map(
      (option) => option.textContent
    );
    expect(choices).toEqual(["At the top", "Finance (Finance)"]);
    await user.click(screen.getByRole("option", { name: /Finance/ }));
    await user.click(dialog.getByRole("button", { name: "Move" }));
    await waitFor(() =>
      expect(calls.of("PUT /hrm/departments/sales")[0]?.body).toMatchObject({
        name: "Sales",
        parent_id: "finance",
      })
    );
  });

  it("offers no changes to somebody who may only look", async () => {
    mockApi(ORG);
    renderWithProviders(
      <OrganizationScreen tab="branches" />,
      as({ "hrm.org.read": "all" })
    );
    const row = within(await screen.findByRole("row", { name: /Dhaka/ }));
    expect(row.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("button", { name: "Add branch" })).toBeNull();
  });
});

describe("employees", () => {
  it("exports the columns that are shown", async () => {
    const calls = mockApi({
      ...ORG,
      "GET /hrm/employees/export": new HttpResponse("name"),
    });
    const { user } = renderWithProviders(<EmployeesScreen />, as(HR));
    await screen.findByText("Rahim Sample");
    await user.click(screen.getByRole("button", { name: "Export to CSV" }));
    await waitFor(() =>
      expect(calls.of("GET /hrm/employees/export")[0]?.query.columns).toBe(
        "name,employee_code,department,designation,branch,status,employment_type,join_date"
      )
    );
  });

  it("does not ask for the organisation when somebody may not see it", async () => {
    const calls = mockApi(ORG);
    renderWithProviders(
      <EmployeesScreen />,
      as({ "hrm.employee.read": "all" })
    );
    await screen.findByText("Rahim Sample");
    expect(calls.of("GET /hrm/branches")).toHaveLength(0);
    expect(screen.queryByRole("link", { name: "New employee" })).toBeNull();
  });

  it("stays on a step until it is right, and sends everything at the end", async () => {
    const calls = mockApi({
      ...ORG,
      "GET /hrm/custom-fields": [field],
      "POST /hrm/employees": rahim,
    });
    const { user } = renderWithProviders(
      <NewEmployeeForm />,
      as({ ...HR, "hrm.employee.sensitive.read": undefined })
    );
    const next = () => user.click(screen.getByRole("button", { name: "Next" }));
    const choose = async (label: RegExp, option: RegExp) => {
      await user.click(screen.getByRole("combobox", { name: label }));
      await user.click(await screen.findByRole("option", { name: option }));
    };
    await user.type(await screen.findByLabelText(/^First name/), "Rahim");
    await next();
    await next();
    expect(await screen.findAllByText("Fill this in")).toHaveLength(5);
    await user.click(screen.getByLabelText(/^Joining date/));
    const day = await screen.findAllByRole("gridcell", { name: "15" });
    await user.click(within(day[0] as HTMLElement).getByRole("button"));
    await choose(/^Legal entity/, /Acme/);
    await choose(/^Branch/, /Dhaka/);
    await choose(/^Department/, /Sales/);
    await choose(/^Designation/, /Officer/);
    await next();
    await screen.findByLabelText(/^Personal email/);
    await next();
    await choose(/^Shirt size/, /XL/);
    await user.click(screen.getByRole("button", { name: "Add employee" }));
    await waitFor(() =>
      expect(calls.of("POST /hrm/employees")[0]?.body).toMatchObject({
        first_name: "Rahim",
        job: { branch_id: "dhaka", employment_type: "permanent" },
        contacts: [],
        custom: { size: "XL" },
      })
    );
  }, 30_000);
});

describe("the profile", () => {
  const PROFILE = {
    ...ORG,
    "GET /hrm/employees/e1": rahim,
    "GET /hrm/custom-fields": [field],
    "GET /hrm/document-types": [type],
  };

  it("says so when the employee is out of reach", async () => {
    mockApi({
      "GET /hrm/employees/e1": failure("EMPLOYEE_NOT_FOUND", 404),
    });
    renderWithProviders(
      <EmployeeLayout employeeId="e1">Page</EmployeeLayout>,
      as(HR)
    );
    expect(
      await screen.findByText(/does not exist, or you may not see them/)
    ).toBeVisible();
    expect(screen.queryByText("Page")).toBeNull();
  });

  it("shows a whole number only on request, and never offers it to others", async () => {
    const calls = mockApi({
      ...PROFILE,
      "POST /hrm/employees/e1/reveal": { value: "1987654321" },
    });
    const { user, unmount } = renderWithProviders(
      <EmployeeTab employeeId="e1" tab="personal" />,
      as(HR)
    );
    expect(await screen.findByText("•••• 1234")).toBeVisible();
    await user.click(screen.getByRole("button", { name: /Show/ }));
    expect(await screen.findByText("1987654321")).toBeVisible();
    expect(calls.of("POST /hrm/employees/e1/reveal")[0]?.body).toEqual({
      field: "nid",
    });
    unmount();
    renderWithProviders(
      <EmployeeTab employeeId="e1" tab="personal" />,
      as({ "hrm.employee.read": "all" })
    );
    expect(await screen.findByText("•••• 1234")).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps a personal number that was left empty", async () => {
    const calls = mockApi({
      ...PROFILE,
      "PATCH /hrm/employees/e1": rahim,
    });
    const { user } = renderWithProviders(
      <EmployeeTab employeeId="e1" tab="personal" />,
      as(HR)
    );
    await user.click(
      await screen.findByRole("button", { name: "Edit personal details" })
    );
    const dialog = within(await screen.findByRole("dialog"));
    await user.clear(dialog.getByLabelText(/^Last name/));
    await user.click(dialog.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.of("PATCH /hrm/employees/e1")).toHaveLength(1)
    );
    const body = calls.of("PATCH /hrm/employees/e1")[0]?.body;
    expect(body).toMatchObject({ first_name: "Rahim", last_name: "" });
    expect(body).not.toHaveProperty("nid");
  });

  it("shows the job history, newest first, and cancels a planned change", async () => {
    const row = (extra: Partial<JobRow>): JobRow => ({
      ...job,
      state: "current",
      can_cancel: false,
      created_at: "2024-01-01T00:00:00Z",
      created_by: "Harun",
      ...extra,
    });
    const calls = mockApi({
      ...PROFILE,
      "GET /hrm/employees/e1/job-history": [
        row({}),
        row({
          id: "j2",
          state: "planned",
          can_cancel: true,
          effective_from: "2027-02-01",
          department: ref("Export"),
          reason: "change",
        }),
      ],
      "DELETE /hrm/employees/e1/job-history/j2": null,
    });
    const { user } = renderWithProviders(
      <EmployeeTab employeeId="e1" tab="job" />,
      as(HR)
    );
    const list = await screen.findByRole("list", { name: "Job history" });
    const items = [...list.children].map((item) => item.textContent);
    expect(items[0]).toContain("Officer · Export");
    expect(items[1]).toContain("Officer · Sales");
    await user.click(screen.getByRole("button", { name: "Cancel change" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Cancel change",
      })
    );
    await waitFor(() =>
      expect(calls.of("DELETE /hrm/employees/e1/job-history/j2")).toHaveLength(
        1
      )
    );
  });

  const passport: EmployeeDocument = {
    id: "d1",
    employee_id: "e1",
    type: { id: "t1", name: "Passport" },
    title: "Passport 2020",
    number: "•••• 7788",
    issued_on: null,
    expires_on: "2027-01-04",
    expiry: "expiring",
    days_left: 5,
    version: 1,
    file_name: "passport.pdf",
    content_type: "application/pdf",
    size: 100,
    can_preview: true,
    uploaded_by: "Harun",
    created_at: "2026-01-01T00:00:00Z",
    archived_at: null,
  };

  it("opens a document with a link of its own", async () => {
    const calls = mockApi({
      ...PROFILE,
      "GET /hrm/employees/e1/documents": [passport],
      "POST /hrm/documents/d1/link": {
        url: "http://127.0.0.1:8343/x?signature=1",
        expires_in: 300,
      },
    });
    const { user } = renderWithProviders(
      <EmployeeTab employeeId="e1" tab="documents" />,
      as({ "hrm.document.read": "all" })
    );
    expect(await screen.findByText("Expires in 5 days")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Add document" })).toBeNull();
    await user.click(
      screen.getByRole("button", { name: "Actions for Passport 2020" })
    );
    expect(screen.queryByRole("menuitem", { name: "Replace" })).toBeNull();
    await user.click(await screen.findByRole("menuitem", { name: "View" }));
    expect(await screen.findByTitle("Passport 2020")).toHaveAttribute(
      "src",
      "http://127.0.0.1:8343/x?signature=1"
    );
    expect(calls.of("POST /hrm/documents/d1/link")[0]?.body).toEqual({
      use: "view",
    });
  });

  it("asks for what the type of a document needs", async () => {
    const calls = mockApi({
      ...PROFILE,
      "GET /hrm/employees/e1/documents": [],
      "POST /hrm/employees/e1/documents": passport,
    });
    const { user } = renderWithProviders(
      <EmployeeTab employeeId="e1" tab="documents" />,
      as(HR)
    );
    await user.click(
      await screen.findByRole("button", { name: "Add document" })
    );
    const dialog = within(await screen.findByRole("dialog"));
    await user.click(dialog.getByRole("combobox", { name: /^Type/ }));
    await user.click(await screen.findByRole("option", { name: "Passport" }));
    await user.type(dialog.getByLabelText(/^Title/), "New passport");
    await user.click(dialog.getByRole("button", { name: "Add document" }));
    expect(await dialog.findAllByText("Fill this in")).toHaveLength(2);
    expect(dialog.getByText("Choose a file")).toBeVisible();
    expect(calls.of("POST /hrm/employees/e1/documents")).toHaveLength(0);
  });

  it("shows the company's own fields in their sections", async () => {
    mockApi(PROFILE);
    renderWithProviders(<EmployeeTab employeeId="e1" tab="custom" />, as(HR));
    expect(await screen.findByText("Uniform")).toBeVisible();
    expect(screen.getByText("Shirt size")).toBeVisible();
    expect(screen.getByText("XL")).toBeVisible();
  });
});

describe("settings", () => {
  it("refuses a pattern without a number, and saves a good one", async () => {
    const settings = {
      employee_code_pattern: "EMP-{seq:04}",
      email_document_reminders: false,
      next_employee_code: "EMP-0026",
      document_max_bytes: 10_000_000,
    };
    const calls = mockApi({
      "GET /hrm/settings": settings,
      "PUT /hrm/settings": settings,
    });
    const { user } = renderWithProviders(
      <HrmSettingsScreen tab="employee-code" />,
      as(HR)
    );
    expect(await screen.findByText("EMP-0026")).toBeVisible();
    const pattern = screen.getByLabelText(/^Pattern/);
    await user.clear(pattern);
    await user.type(pattern, "EMP");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(/^Use \{seq\}/)).toBeVisible();
    await user.type(pattern, "-{{seq}");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.of("PUT /hrm/settings")[0]?.body).toEqual({
        employee_code_pattern: "EMP-{seq}",
        email_document_reminders: false,
      })
    );
  });

  it("never sends the type of a saved field", async () => {
    const calls = mockApi({
      "GET /hrm/custom-fields": [field],
      "PUT /hrm/custom-fields/f1": field,
    });
    const { user } = renderWithProviders(
      <HrmSettingsScreen tab="custom-fields" />,
      as(HR)
    );
    await user.click(
      await screen.findByRole("button", { name: "Actions for Shirt size" })
    );
    await user.click(await screen.findByRole("menuitem", { name: "Edit" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user.type(dialog.getByLabelText(/^Options/), "{enter}XXL");
    await user.click(dialog.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.of("PUT /hrm/custom-fields/f1")).toHaveLength(1)
    );
    const body = calls.of("PUT /hrm/custom-fields/f1")[0]?.body;
    expect(body).toMatchObject({ options: ["M", "XL", "XXL"] });
    expect(body).not.toHaveProperty("type");
  });
});
