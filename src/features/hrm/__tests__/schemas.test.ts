import { describe, expect, it } from "vitest";

import type { CustomField, DocumentType } from "../types/hrm.types";
import { documentSchema } from "../schemas/document.schema";
import {
  contactSchema,
  customSchema,
  emptyEmployee,
  employeeSchema,
  jobChangeSchema,
} from "../schemas/employee.schema";
import { emptyOrg, orgBody, orgSchema } from "../schemas/organization.schema";
import {
  codePatternSchema,
  customFieldSchema,
  documentTypeSchema,
} from "../schemas/settings.schema";

const t = (key: string) => key;

/** The messages by field, such as "job.branch_id". */
const problems = (result: {
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) =>
  Object.fromEntries(
    (result.error?.issues ?? []).map((i) => [i.path.join("."), i.message])
  );

describe("orgSchema", () => {
  it("asks only for what this kind has", () => {
    expect(problems(orgSchema("branches", t).safeParse(emptyOrg()))).toEqual({
      name: "required",
      code: "required",
      legal_entity_id: "required",
    });
    expect(
      problems(orgSchema("designations", t).safeParse(emptyOrg()))
    ).toEqual({ name: "required" });
  });

  it("sends nothing that belongs to another kind", () => {
    const values = orgSchema("cost-centres", t).parse({
      ...emptyOrg(),
      name: " Sales ",
      code: "CC-1",
    });
    expect(orgBody("cost-centres", values)).toEqual({
      name: "Sales",
      code: "CC-1",
    });
  });

  it("keeps a saved number when the field stays empty", () => {
    const parse = (tin: string) =>
      orgBody(
        "legal-entities",
        orgSchema("legal-entities", t).parse({ ...emptyOrg(), name: "A", tin })
      );
    expect(parse("")).not.toHaveProperty("tin");
    expect(parse("1234 5678 9012")).toHaveProperty("tin", "123456789012");
  });

  it("reads salaries as poisha, lowest first", () => {
    const grade = { ...emptyOrg(), name: "A", code: "A", rank: "1" };
    const schema = orgSchema("grades", t);
    expect(
      orgBody(
        "grades",
        schema.parse({ ...grade, salary_min: "15,000", salary_max: "20000.50" })
      )
    ).toMatchObject({ rank: 1, salary_min: 1_500_000, salary_max: 2_000_050 });
    expect(
      problems(
        schema.safeParse({ ...grade, salary_min: "20", salary_max: "10" })
      )
    ).toEqual({ salary_max: "salaryRange" });
  });
});

const field = (extra: Partial<CustomField>): CustomField => ({
  id: "f",
  key: "size",
  label: "Size",
  type: "text",
  options: [],
  required: false,
  section: "",
  sort: 0,
  archived_at: null,
  ...extra,
});

describe("employeeSchema", () => {
  const job = {
    ...emptyEmployee([]).job,
    legal_entity_id: "l",
    branch_id: "b",
    department_id: "d",
    designation_id: "g",
  };
  const valid = {
    ...emptyEmployee([]),
    first_name: "Rahim",
    join_date: "2026-12-30",
    job,
  };

  it("names the missing fields the way the API does", () => {
    const result = employeeSchema([], t).safeParse(emptyEmployee([]));
    expect(problems(result)).toMatchObject({
      first_name: "required",
      join_date: "required",
      "job.branch_id": "required",
    });
  });

  it("sends empty fields as nothing, and leaves out an empty contact", () => {
    const body = employeeSchema([], t).parse(valid);
    expect(body).toMatchObject({
      name_bn: null,
      nid: null,
      phone: null,
      job: { grade_id: null, manager_employee_id: null },
      contacts: [],
    });
  });

  it("checks a contact as soon as something is filled in", () => {
    const contacts = [{ name: "Karim", relation: "", phone: "", address: "" }];
    expect(
      problems(employeeSchema([], t).safeParse({ ...valid, contacts }))
    ).toEqual({
      "contacts.0.relation": "required",
      "contacts.0.phone": "phone",
    });
  });

  it.each([
    ["nid", "123", "nid"],
    ["tin", "123", "tin"],
    ["passport_number", "A1", "passport"],
    ["work_email", "nobody", "email"],
  ])("refuses the %s %s", (name, value, message) => {
    expect(
      problems(employeeSchema([], t).safeParse({ ...valid, [name]: value }))
    ).toEqual({ [name]: message });
  });
});

describe("customSchema", () => {
  it("turns text into the type of each field", () => {
    const fields = [
      field({ key: "size", required: true }),
      field({ key: "age", type: "number" }),
      field({ key: "car", type: "boolean" }),
      field({ key: "empty" }),
      field({ key: "old", required: true, archived_at: "2026-01-01" }),
    ];
    expect(
      customSchema(fields, t).parse({
        size: "XL",
        age: "4.5",
        car: "false",
        empty: "",
      })
    ).toEqual({ size: "XL", age: 4.5, car: false });
    expect(
      problems(
        customSchema(fields, t).safeParse({
          size: "",
          age: "many",
          car: "",
          empty: "",
        })
      )
    ).toEqual({ size: "required", age: "number" });
  });
});

describe("jobChangeSchema", () => {
  const values = {
    legal_entity_id: "l",
    branch_id: "b",
    department_id: "d",
    designation_id: "g",
    grade_id: "",
    cost_centre_id: "",
    manager_employee_id: "",
    employment_type: "permanent",
    note: "",
  };
  const parse = (isPlan: boolean, effective_from: string) =>
    problems(
      jobChangeSchema(isPlan, "2026-12-30", t).safeParse({
        ...values,
        effective_from,
      })
    );

  it("keeps corrections until today, and plans after it", () => {
    expect(parse(false, "2026-12-30")).toEqual({});
    expect(parse(false, "2026-12-31")).toEqual({ effective_from: "pastDay" });
    expect(parse(true, "2026-12-31")).toEqual({});
    expect(parse(true, "2026-12-30")).toEqual({ effective_from: "futureDay" });
    expect(parse(true, "")).toEqual({ effective_from: "required" });
  });
});

it("contactSchema stores a phone number in one form", () => {
  expect(
    contactSchema(t).parse({
      name: "Karim",
      relation: "Brother",
      phone: "01712 345678",
      address: "",
    })
  ).toEqual({
    name: "Karim",
    relation: "Brother",
    phone: "+8801712345678",
    address: null,
  });
});

describe("documentSchema", () => {
  const types: DocumentType[] = [
    {
      id: "passport",
      name: "Passport",
      requires_number: true,
      requires_expiry: true,
      reminder_days: [30],
      archived_at: null,
    },
  ];
  const values = {
    file: null,
    document_type_id: "",
    title: "",
    number: "",
    issued_on: "",
    expires_on: "",
  };

  it("asks for the number and the date that the type needs", () => {
    expect(problems(documentSchema(types, false, t).safeParse(values))).toEqual(
      {
        file: "file",
        document_type_id: "required",
        title: "required",
      }
    );
    const passport = {
      ...values,
      file: new File(["x"], "p.pdf"),
      document_type_id: "passport",
      title: "Passport",
    };
    expect(
      problems(documentSchema(types, false, t).safeParse(passport))
    ).toEqual({ number: "required", expires_on: "required" });
    // The saved number stays when a document is replaced.
    expect(
      problems(
        documentSchema(types, true, t).safeParse({
          ...passport,
          expires_on: "2030-01-01",
        })
      )
    ).toEqual({});
  });
});

describe("settings", () => {
  it.each([
    ["EMP-{seq:04}", true],
    ["{year}/{seq}", true],
    ["EMP", false],
    ["{seq}{seq}", false],
    ["EMP {seq}", false],
    ["{seq:09}", false],
  ])("the code pattern %s: %s", (pattern, isValid) => {
    const { success } = codePatternSchema(t).safeParse({
      employee_code_pattern: pattern,
      email_document_reminders: false,
    });
    expect(success).toBe(isValid);
  });

  it("reads options line by line, and needs them for a choice", () => {
    const values = {
      label: "Size",
      type: "select",
      options: " S \n\nM\nS",
      required: false,
      section: "",
      sort: "2",
    };
    expect(customFieldSchema(t).parse(values)).toMatchObject({
      options: ["S", "M"],
      sort: 2,
    });
    expect(
      problems(customFieldSchema(t).safeParse({ ...values, options: " " }))
    ).toEqual({ options: "options" });
  });

  it("reads the reminder days", () => {
    const parse = (reminder_days: string) =>
      documentTypeSchema(t).safeParse({
        name: "Visa",
        requires_number: false,
        requires_expiry: true,
        reminder_days,
      });
    expect(parse("30, 7,0").data?.reminder_days).toEqual([30, 7, 0]);
    expect(parse("").data?.reminder_days).toEqual([]);
    expect(problems(parse("soon"))).toEqual({ reminder_days: "days" });
    expect(problems(parse("400"))).toEqual({ reminder_days: "days" });
  });
});
