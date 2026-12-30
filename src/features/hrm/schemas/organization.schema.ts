import { z } from "zod";

import { DEFAULT_TIMEZONE } from "@/lib/date";
import type { Translate } from "@/lib/validation";

import type { OrgInput, OrgKind, OrgUnit } from "../types/hrm.types";
import { addressValues, hrmRules } from "./fields";

/** The fields of each kind, in the order of the form. */
const FIELDS = {
  "legal-entities": [
    ...["name", "short_name", "tin", "bin", "address", "is_default"],
  ],
  branches: [
    ...["name", "code", "legal_entity_id", "phone", "timezone", "address"],
  ],
  departments: [
    ...["name", "code", "parent_id", "head_employee_id", "cost_centre_id"],
  ],
  designations: ["name", "grade_id"],
  grades: ["name", "code", "rank", "salary_min", "salary_max"],
  "cost-centres": ["name", "code"],
} satisfies Record<OrgKind, string[]>;

export const hasField = (kind: OrgKind, name: string) =>
  (FIELDS[kind] as string[]).includes(name);

const taka = (poisha?: number | null) =>
  poisha === null || poisha === undefined ? "" : String(poisha / 100);

/** The form of a record. One form serves every kind, and shows the fields it has. */
export const orgValues = (row?: OrgUnit) => ({
  name: row?.name ?? "",
  short_name: row?.short_name ?? "",
  // The API sends these masked, so the form starts empty.
  tin: "",
  bin: "",
  address: addressValues({ ...row?.address }),
  is_default: row?.is_default ?? false,
  code: row?.code ?? "",
  legal_entity_id: row?.legal_entity?.id ?? "",
  phone: row?.phone ?? "",
  timezone: row?.timezone ?? DEFAULT_TIMEZONE,
  parent_id: row?.parent?.id ?? "",
  head_employee_id: row?.head?.id ?? "",
  cost_centre_id: row?.cost_centre?.id ?? "",
  grade_id: row?.grade?.id ?? "",
  rank: row?.rank === undefined ? "" : String(row.rank),
  salary_min: taka(row?.salary_min),
  salary_max: taka(row?.salary_max),
});

export const emptyOrg = () => orgValues();

export type OrgValues = ReturnType<typeof orgValues>;

export const orgSchema = (kind: OrgKind, t: Translate) => {
  const r = hrmRules(t);
  /** A rule that only counts when this kind has the field. */
  const only = <T extends z.ZodType<unknown, string>>(name: string, rule: T) =>
    hasField(kind, name) ? rule : z.string();
  return z
    .object({
      name: r.text,
      short_name: r.optionalText(40),
      tin: r.personalNumber("tin"),
      bin: r.personalNumber("bin"),
      address: r.address,
      is_default: z.boolean(),
      code: only(
        "code",
        z
          .string()
          .trim()
          .min(1, { error: t("required") })
          .max(20, { error: t("tooLong") })
          .regex(/^[\w./-]*$/, { error: t("unitCode") })
      ),
      legal_entity_id: only("legal_entity_id", r.required),
      phone: r.phone,
      timezone: z.string(),
      parent_id: r.optional,
      head_employee_id: r.optional,
      cost_centre_id: r.optional,
      grade_id: r.optional,
      rank: only("rank", r.wholeNumber(1000)),
      salary_min: r.optionalMoney,
      salary_max: r.optionalMoney,
    })
    .refine(
      ({ salary_min, salary_max }) =>
        salary_min === null || salary_max === null || salary_min <= salary_max,
      { path: ["salary_max"], error: t("salaryRange") }
    );
};

/** What the API takes for this kind. An empty TIN or BIN means: keep the saved one. */
export function orgBody(
  kind: OrgKind,
  values: z.output<ReturnType<typeof orgSchema>>
): OrgInput {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([name, value]) =>
        hasField(kind, name) &&
        !((name === "tin" || name === "bin") && value === null)
    )
  );
}
