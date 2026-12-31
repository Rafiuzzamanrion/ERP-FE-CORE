import { describe, expect, it } from "vitest";

import {
  delegationSchema,
  settingsSchema,
  stepValues,
  workflowSchema,
  workflowValues,
} from "../schemas/approvals.schema";

const t = (key: string) => key;
const problems = (result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) => result.error?.issues.map((i) => [i.path.join("."), i.message]);

describe("delegationSchema", () => {
  const values = {
    user_id: "",
    delegate_user_id: "u2",
    starts_on: "2027-01-10",
    ends_on: "2027-01-12",
    subject_types: [],
    reason: " Leave ",
  };

  it("sends the person who asks as null", () => {
    expect(delegationSchema(t).parse(values)).toEqual({
      ...values,
      user_id: null,
      reason: "Leave",
    });
  });

  it("refuses an end before the start", () => {
    const result = delegationSchema(t).safeParse({
      ...values,
      ends_on: "2027-01-09",
    });
    expect(problems(result)).toEqual([["ends_on", "endBeforeStart"]]);
  });
});

describe("workflowSchema", () => {
  const values = { ...workflowValues(), name: "Large amounts" };

  it("starts with one step of the line manager", () => {
    expect(workflowSchema(t).parse(values)).toEqual({
      name: "Large amounts",
      active: true,
      priority: 0,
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
          approver_kind: "line_manager",
          line_level: 1,
          approver_ref: null,
          mode: "any_one",
          escalate_after_hours: null,
          escalate_to: null,
          escalate_to_ref: null,
        },
      ],
    });
  });

  it("asks which role or person approves, and who it goes to", () => {
    const result = workflowSchema(t).safeParse({
      ...values,
      steps: [
        { ...stepValues(), approver_kind: "role", escalate_to: "user" },
        { ...stepValues(), escalate_after_hours: "0" },
      ],
    });
    expect(problems(result)).toEqual([
      ["steps.0.approver_role", "required"],
      ["steps.0.escalate_user", "required"],
      ["steps.1.escalate_after_hours", "hours"],
    ]);
  });

  it("keeps only the choice that fits, and turns taka into poisha", () => {
    const parsed = workflowSchema(t).parse({
      ...values,
      amount_min: "1,000",
      steps: [
        {
          ...stepValues(),
          approver_kind: "user",
          approver_role: "left over",
          approver_user: "u9",
          escalate_after_hours: "12",
          escalate_to: "role",
          escalate_role: "r1",
        },
      ],
    });
    expect(parsed.conditions.amount_min).toBe(100_000);
    expect(parsed.steps[0]).toMatchObject({
      approver_ref: "u9",
      line_level: null,
      escalate_after_hours: 12,
      escalate_to: "role",
      escalate_to_ref: "r1",
    });
  });

  it("refuses a lowest amount above the highest", () => {
    const result = workflowSchema(t).safeParse({
      ...values,
      amount_min: "10",
      amount_max: "5",
    });
    expect(problems(result)).toEqual([["amount_max", "amountRange"]]);
  });
});

it("settingsSchema takes 1 to 720 hours", () => {
  const values = {
    reminder_hours: "24",
    escalation_hours: "721",
    email_notifications: false,
  };
  expect(problems(settingsSchema(t).safeParse(values))).toEqual([
    ["escalation_hours", "hours"],
  ]);
});
