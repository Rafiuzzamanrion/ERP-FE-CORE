import { z } from "zod";

import type { Translate } from "@/lib/validation";

import {
  LIFECYCLE_TYPES,
  type Employee,
  type LifecycleInput,
  type LifecycleType,
} from "../types/hrm.types";
import { jobValues } from "./employee.schema";
import { hrmRules } from "./fields";

/** What each action may change. The API has the same list. */
export const LIFECYCLE_FIELDS = {
  confirmation: ["employment_type"],
  probation_extension: ["probation_end_date"],
  promotion: ["designation_id", "grade_id"],
  transfer: [
    "department_id",
    "branch_id",
    "legal_entity_id",
    "cost_centre_id",
    "manager_employee_id",
  ],
  grade_change: ["grade_id"],
  employment_type_change: ["employment_type", "contract_end_date"],
  contract_renewal: ["contract_end_date"],
} as const satisfies Record<LifecycleType, readonly string[]>;

export type LifecycleField = (typeof LIFECYCLE_FIELDS)[LifecycleType][number];

export const fieldsOf = (type: LifecycleType): readonly LifecycleField[] =>
  LIFECYCLE_FIELDS[type];

/** Those may be left open. */
const CAN_BE_EMPTY: LifecycleField[] = [
  "grade_id",
  "cost_centre_id",
  "manager_employee_id",
];

const nowOf = (employee: Employee): Record<LifecycleField, string> => ({
  ...jobValues(employee.job),
  probation_end_date: employee.probation_end_date ?? "",
  contract_end_date: employee.contract_end_date ?? "",
});

/** The actions that make sense for this person. */
export const typesFor = ({ status, job }: Employee): LifecycleType[] =>
  LIFECYCLE_TYPES.filter((type) => {
    if (type === "confirmation" || type === "probation_extension") {
      return status === "probation";
    }
    if (type === "contract_renewal") return job.employment_type === "contract";
    return status !== "separated";
  });

/** The form starts from what is true now. */
export const lifecycleValues = (
  type: LifecycleType,
  employee: Employee
): Record<string, string> => {
  const now = nowOf(employee);
  if (type === "confirmation" && now.employment_type === "probation") {
    now.employment_type = "permanent";
  }
  return {
    effective_from: "",
    ...Object.fromEntries(fieldsOf(type).map((field) => [field, now[field]])),
    reason: "",
    note: "",
    document_id: "",
  };
};

export const lifecycleSchema = (
  type: LifecycleType,
  employee: Employee,
  t: Translate
) => {
  const r = hrmRules(t);
  const now = nowOf(employee);
  const fields = fieldsOf(type);
  const about = z.object({
    effective_from: r.required,
    reason: z
      .string()
      .trim()
      .min(1, { error: t("required") })
      .max(255, { error: t("tooLong") }),
    note: z
      .string()
      .trim()
      .max(500, { error: t("tooLong") }),
    document_id: r.optional,
  });
  // The fields depend on the type, so the form is a plain record of texts.
  return z
    .record(z.string(), z.string())
    .transform((values, context): LifecycleInput => {
      const refuse = (field: string, message: string) =>
        context.addIssue({ code: "custom", path: [field], message });
      const parsed = about.safeParse(values);
      for (const issue of parsed.error?.issues ?? []) {
        refuse(String(issue.path[0]), issue.message);
      }
      const changes: LifecycleInput["changes"] = {};
      let isComplete = true;
      for (const field of fields) {
        const value = values[field] ?? "";
        const isExtra = field === "contract_end_date" && fields.length > 1;
        // It only belongs to a contract. The API clears it otherwise.
        if (isExtra && values.employment_type !== "contract") continue;
        if (!value && !CAN_BE_EMPTY.includes(field)) {
          refuse(field, t("required"));
          isComplete = false;
        } else if (value !== now[field]) changes[field] = value || null;
      }
      const [first] = fields;
      const isSame = isComplete && Object.keys(changes).length === 0;
      if (isSame && type !== "confirmation" && first) {
        refuse(first, t("somethingNew"));
      }
      return parsed.success ? { type, ...parsed.data, changes } : z.NEVER;
    });
};
