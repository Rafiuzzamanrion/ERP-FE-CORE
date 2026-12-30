import { z } from "zod";

import type { Translate } from "@/lib/validation";

import type {
  Contact,
  CustomField,
  CustomValue,
  Employee,
  Job,
} from "../types/hrm.types";
import { addressValues, hrmRules } from "./fields";

// --- Values: what the inputs hold -----------------------------------------------------

export const personalValues = (row?: Employee) => ({
  first_name: row?.first_name ?? "",
  last_name: row?.last_name ?? "",
  name_bn: row?.name_bn ?? "",
  date_of_birth: row?.date_of_birth ?? "",
  gender: row?.gender ?? "",
  marital_status: row?.marital_status ?? "",
  blood_group: row?.blood_group ?? "",
  festival_group: row?.festival_group ?? "",
  // The API sends these masked, so the form starts empty.
  nid: "",
  tin: "",
  passport_number: "",
});

export const reachValues = (row?: Employee) => ({
  work_email: row?.work_email ?? "",
  personal_email: row?.personal_email ?? "",
  phone: row?.phone ?? "",
  alternate_phone: row?.alternate_phone ?? "",
  present_address: addressValues({ ...row?.present_address }),
  permanent_address: addressValues({ ...row?.permanent_address }),
});

export const workValues = (row?: Employee) => ({
  join_date: row?.join_date ?? "",
  status: (row?.status ?? "active") as string,
  contract_end_date: row?.contract_end_date ?? "",
  user_id: row?.user_id ?? "",
});

export const jobValues = (job?: Job) => ({
  legal_entity_id: job?.legal_entity.id ?? "",
  branch_id: job?.branch.id ?? "",
  department_id: job?.department.id ?? "",
  designation_id: job?.designation.id ?? "",
  grade_id: job?.grade?.id ?? "",
  cost_centre_id: job?.cost_centre?.id ?? "",
  manager_employee_id: job?.manager?.id ?? "",
  employment_type: (job?.employment_type ?? "permanent") as string,
});

export const contactValues = (contact?: Contact) => ({
  name: contact?.name ?? "",
  relation: contact?.relation ?? "",
  phone: contact?.phone ?? "",
  address: contact?.address ?? "",
});

export const isInUse = (field: { archived_at: string | null }) =>
  field.archived_at === null;

/** Every custom value is text in the form, also "true" and "4.5". */
export const customValues = (
  fields: CustomField[],
  custom: Record<string, CustomValue> = {}
): Record<string, string> =>
  Object.fromEntries(
    fields
      .filter(isInUse)
      .map(({ key }) => [key, key in custom ? String(custom[key]) : ""])
  );

export const emptyEmployee = (fields: CustomField[]) => ({
  ...personalValues(),
  ...reachValues(),
  ...workValues(),
  job: jobValues(),
  contacts: [contactValues()],
  custom: customValues(fields),
});

export type EmployeeValues = ReturnType<typeof emptyEmployee>;

// --- Schemas: what the API gets --------------------------------------------------------

export const personalSchema = (t: Translate) => {
  const r = hrmRules(t);
  return z.object({
    first_name: r.text,
    last_name: z
      .string()
      .trim()
      .max(120, { error: t("tooLong") }),
    name_bn: r.optionalText(240),
    date_of_birth: r.optional,
    gender: r.optional,
    marital_status: r.optional,
    blood_group: r.optional,
    festival_group: r.optional,
    nid: r.personalNumber("nid"),
    tin: r.personalNumber("tin"),
    passport_number: r.personalNumber("passport_number"),
  });
};

export const reachSchema = (t: Translate) => {
  const r = hrmRules(t);
  return z.object({
    work_email: r.optionalEmail,
    personal_email: r.optionalEmail,
    phone: r.phone,
    alternate_phone: r.phone,
    present_address: r.address,
    permanent_address: r.address,
  });
};

export const workSchema = (t: Translate) => {
  const r = hrmRules(t);
  return z.object({
    join_date: r.required,
    status: r.required,
    contract_end_date: r.optional,
    user_id: r.optional,
  });
};

export const jobSchema = (t: Translate) => {
  const r = hrmRules(t);
  return z.object({
    legal_entity_id: r.required,
    branch_id: r.required,
    department_id: r.required,
    designation_id: r.required,
    grade_id: r.optional,
    cost_centre_id: r.optional,
    manager_employee_id: r.optional,
    employment_type: r.required,
  });
};

/** `today` is the day in Dhaka. A correction is until then, a plan is after it. */
export const jobChangeSchema = (isPlan: boolean, today: string, t: Translate) =>
  jobSchema(t).extend({
    effective_from: hrmRules(t).required.refine(
      // Dates in this form sort as text. An empty one has its own message.
      (day) => !day || day > today === isPlan,
      { error: t(isPlan ? "futureDay" : "pastDay") }
    ),
    note: z
      .string()
      .trim()
      .max(500, { error: t("tooLong") }),
  });

export const contactSchema = (t: Translate) => {
  const r = hrmRules(t);
  return z.object({
    name: r.text,
    relation: r.text,
    phone: r.requiredPhone,
    address: r.optionalText(500),
  });
};

const isFilled = (contact: ReturnType<typeof contactValues>) =>
  Object.values(contact).some((value) => value.trim());

/** Contacts that are left empty do not count. */
const contactsSchema = (t: Translate) =>
  z
    .array(z.record(z.string(), z.string()))
    .transform((rows) => rows as ReturnType<typeof contactValues>[])
    .transform((rows) => rows.filter(isFilled))
    .pipe(z.array(contactSchema(t)));

const customRule = (field: CustomField, t: Translate) =>
  z.string().transform((value, context): CustomValue | undefined => {
    const text = value.trim();
    const fail = (message: string) => {
      context.addIssue({ code: "custom", message });
      return z.NEVER;
    };
    if (!text) return field.required ? fail(t("required")) : undefined;
    if (field.type === "boolean") return text === "true";
    if (field.type !== "number") return text;
    const number = Number(text);
    return Number.isFinite(number) ? number : fail(t("number"));
  });

/** The company's own fields. Those that are left empty are not sent. */
export const customSchema = (fields: CustomField[], t: Translate) =>
  z
    .object(
      Object.fromEntries(
        fields.filter(isInUse).map((field) => [field.key, customRule(field, t)])
      )
    )
    .transform(
      (values) =>
        Object.fromEntries(
          Object.entries(values).filter(([, value]) => value !== undefined)
        ) as Record<string, CustomValue>
    );

export const employeeSchema = (fields: CustomField[], t: Translate) =>
  z.object({
    ...personalSchema(t).shape,
    ...reachSchema(t).shape,
    ...workSchema(t).shape,
    job: jobSchema(t),
    contacts: contactsSchema(t),
    custom: customSchema(fields, t),
  });

/** For an edit: a personal number that was left empty keeps its saved value. */
export function withoutEmptyNumbers<T extends Record<string, unknown>>(
  values: T
): Partial<T> {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([name, value]) =>
        value !== null || !["nid", "tin", "passport_number"].includes(name)
    )
  ) as Partial<T>;
}
