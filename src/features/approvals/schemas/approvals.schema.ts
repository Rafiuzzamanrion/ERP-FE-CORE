import { z } from "zod";

import { hrmRules } from "@/features/hrm/schemas/fields";
import type { Translate } from "@/lib/validation";

import {
  APPROVER_KINDS,
  ESCALATE_TO,
  STEP_MODES,
  type ApprovalSettings,
  type StepInput,
  type Workflow,
  type WorkflowInput,
  type WorkflowStep,
} from "../types/approvals.types";

const MAX_HOURS = 24 * 30;

const isHours = (text: string) =>
  /^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= MAX_HOURS;

const hours = (t: Translate) =>
  z
    .string()
    .trim()
    .refine(isHours, { error: t("hours") })
    .transform(Number);

/** Empty means the general setting. */
const optionalHours = (t: Translate) =>
  z
    .string()
    .trim()
    .refine((text) => !text || isHours(text), { error: t("hours") })
    .transform((text) => (text ? Number(text) : null));

export const commentSchema = (t: Translate) =>
  z.object({
    comment: z
      .string()
      .trim()
      .max(500, { error: t("tooLong") }),
  });

export const delegationSchema = (t: Translate) => {
  const r = hrmRules(t);
  return z
    .object({
      user_id: r.optional,
      delegate_user_id: r.required,
      starts_on: r.required,
      ends_on: r.required,
      subject_types: z.array(z.string()),
      reason: z
        .string()
        .trim()
        .max(255, { error: t("tooLong") }),
    })
    .refine(({ starts_on, ends_on }) => ends_on >= starts_on, {
      path: ["ends_on"],
      error: t("endBeforeStart"),
    });
};

// --- Workflows: a step holds one input for each kind of approver ------------------------

export const stepValues = (step?: WorkflowStep) => {
  const refOf = (is: boolean, ref?: string | null) => (is && ref) || "";
  return {
    approver_kind: step?.approver_kind ?? ("line_manager" as const),
    line_level: String(step?.line_level ?? 1),
    approver_role: refOf(step?.approver_kind === "role", step?.approver_ref),
    approver_user: refOf(step?.approver_kind === "user", step?.approver_ref),
    mode: step?.mode ?? ("any_one" as const),
    escalate_after_hours: String(step?.escalate_after_hours ?? ""),
    escalate_to: (step?.escalate_to ?? "") as string,
    escalate_role: refOf(step?.escalate_to === "role", step?.escalate_to_ref),
    escalate_user: refOf(step?.escalate_to === "user", step?.escalate_to_ref),
  };
};

const taka = (poisha: number | null | undefined) =>
  poisha == null ? "" : String(poisha / 100);

export const workflowValues = (workflow?: Workflow) => ({
  name: workflow?.name ?? "",
  active: workflow?.active ?? true,
  priority: String(workflow?.priority ?? 0),
  department_ids: workflow?.conditions.department_ids ?? [],
  branch_ids: workflow?.conditions.branch_ids ?? [],
  legal_entity_ids: workflow?.conditions.legal_entity_ids ?? [],
  // No screen sets these yet. They stay as they are.
  subtypes: workflow?.conditions.subtypes ?? [],
  amount_min: taka(workflow?.conditions.amount_min),
  amount_max: taka(workflow?.conditions.amount_max),
  steps: workflow?.steps.map(stepValues) ?? [stepValues()],
});

export type WorkflowValues = ReturnType<typeof workflowValues>;

const stepSchema = (t: Translate) =>
  z
    .object({
      approver_kind: z.enum(APPROVER_KINDS),
      line_level: z.string(),
      approver_role: z.string(),
      approver_user: z.string(),
      mode: z.enum(STEP_MODES),
      escalate_after_hours: optionalHours(t),
      escalate_to: z.literal("").or(z.enum(ESCALATE_TO)),
      escalate_role: z.string(),
      escalate_user: z.string(),
    })
    .superRefine((step, context) => {
      const missing = [
        step.approver_kind === "role" && !step.approver_role && "approver_role",
        step.approver_kind === "user" && !step.approver_user && "approver_user",
        step.escalate_to === "role" && !step.escalate_role && "escalate_role",
        step.escalate_to === "user" && !step.escalate_user && "escalate_user",
      ];
      for (const path of missing) {
        if (path) {
          context.addIssue({
            code: "custom",
            path: [path],
            message: t("required"),
          });
        }
      }
    })
    .transform((step): StepInput => ({
      approver_kind: step.approver_kind,
      line_level:
        step.approver_kind === "line_manager" ? Number(step.line_level) : null,
      approver_ref:
        step.approver_kind === "role"
          ? step.approver_role
          : step.approver_kind === "user"
            ? step.approver_user
            : null,
      mode: step.mode,
      escalate_after_hours: step.escalate_after_hours,
      escalate_to: step.escalate_to || null,
      escalate_to_ref:
        step.escalate_to === "role"
          ? step.escalate_role
          : step.escalate_to === "user"
            ? step.escalate_user
            : null,
    }));

export const workflowSchema = (t: Translate) => {
  const r = hrmRules(t);
  const ids = z.array(z.string());
  return z
    .object({
      name: r.text,
      active: z.boolean(),
      priority: r.wholeNumber(1000),
      department_ids: ids,
      branch_ids: ids,
      legal_entity_ids: ids,
      subtypes: ids,
      amount_min: r.optionalMoney,
      amount_max: r.optionalMoney,
      steps: z.array(stepSchema(t)),
    })
    .refine(
      ({ amount_min: min, amount_max: max }) =>
        min === null || max === null || min <= max,
      { path: ["amount_max"], error: t("amountRange") }
    )
    .transform(
      ({ name, active, priority, steps, ...conditions }): WorkflowInput => ({
        name,
        active,
        priority,
        conditions,
        steps,
      })
    );
};

export const testSchema = (t: Translate) => {
  const r = hrmRules(t);
  return z.object({ employee_id: r.required, amount: r.optionalMoney });
};

export const settingsValues = (settings: ApprovalSettings) => ({
  reminder_hours: String(settings.reminder_hours),
  escalation_hours: String(settings.escalation_hours),
  email_notifications: settings.email_notifications,
});

export const settingsSchema = (t: Translate) =>
  z.object({
    reminder_hours: hours(t),
    escalation_hours: hours(t),
    email_notifications: z.boolean(),
  });
