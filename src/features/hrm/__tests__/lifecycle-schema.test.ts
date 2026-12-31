import { describe, expect, it } from "vitest";

import {
  lifecycleSchema,
  lifecycleValues,
  typesFor,
} from "../schemas/lifecycle.schema";
import type { Employee } from "../types/hrm.types";

const t = (key: string) => key;
const ref = (name: string) => ({ id: name, name });
const employee = {
  id: "e1",
  status: "active",
  probation_end_date: null,
  contract_end_date: null,
  job: {
    legal_entity: ref("acme"),
    branch: ref("dhaka"),
    department: ref("sales"),
    designation: ref("officer"),
    grade: ref("g1"),
    cost_centre: null,
    manager: null,
    employment_type: "permanent",
  },
} as unknown as Employee;
const about = {
  effective_from: "2027-01-01",
  reason: "Good work",
  note: "",
  document_id: "",
};

describe("lifecycleSchema", () => {
  it("sends only what changes, and an emptied field as null", () => {
    const values = {
      ...lifecycleValues("promotion", employee),
      ...about,
      designation_id: "manager",
      grade_id: "",
    };
    expect(lifecycleSchema("promotion", employee, t).parse(values)).toEqual({
      type: "promotion",
      effective_from: "2027-01-01",
      changes: { designation_id: "manager", grade_id: null },
      reason: "Good work",
      note: "",
      document_id: null,
    });
  });

  it("asks for something new", () => {
    const result = lifecycleSchema("transfer", employee, t).safeParse({
      ...lifecycleValues("transfer", employee),
      ...about,
    });
    expect(result.error?.issues[0]).toMatchObject({
      path: ["department_id"],
      message: "somethingNew",
    });
  });

  it("needs no change to confirm somebody, and proposes permanent", () => {
    const person = {
      ...employee,
      status: "probation",
      job: { ...employee.job, employment_type: "probation" },
    } as Employee;
    const parsed = lifecycleSchema("confirmation", person, t).parse({
      ...lifecycleValues("confirmation", person),
      ...about,
    });
    expect(parsed.changes).toEqual({ employment_type: "permanent" });
    const plain = lifecycleSchema("confirmation", employee, t).parse({
      ...lifecycleValues("confirmation", employee),
      ...about,
    });
    expect(plain.changes).toEqual({});
  });

  it("needs a last day for a contract", () => {
    const result = lifecycleSchema(
      "employment_type_change",
      employee,
      t
    ).safeParse({
      ...lifecycleValues("employment_type_change", employee),
      ...about,
      employment_type: "contract",
    });
    expect(result.error?.issues[0]).toMatchObject({
      path: ["contract_end_date"],
      message: "required",
    });
  });
});

describe("typesFor", () => {
  it("offers only what fits the person", () => {
    expect(typesFor(employee)).toEqual([
      "promotion",
      "transfer",
      "grade_change",
      "employment_type_change",
    ]);
    expect(typesFor({ ...employee, status: "probation" })).toContain(
      "confirmation"
    );
    expect(
      typesFor({
        ...employee,
        job: { ...employee.job, employment_type: "contract" },
      })
    ).toContain("contract_renewal");
  });
});
