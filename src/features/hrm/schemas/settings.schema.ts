import { z } from "zod";

import type { Translate } from "@/lib/validation";

import {
  CUSTOM_FIELD_TYPES,
  type CustomField,
  type DocumentType,
  type HrmSettings,
} from "../types/hrm.types";
import { hrmRules } from "./fields";

/** The API checks the same: {seq} once, and nothing that is hard to read aloud. */
const PATTERN = /^(?:[A-Za-z0-9/_.-]|\{year\}|\{seq(?::0[2-8])?\})+$/;

/** Days before an end, such as "30, 7, 0". */
const dayList = (t: Translate) =>
  z.string().transform((text, context) => {
    const parts = text
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const isValid = parts.every(
      (part) => /^\d+$/.test(part) && Number(part) <= 365
    );
    if (isValid && parts.length <= 10) return parts.map(Number);
    context.addIssue({ code: "custom", message: t("days") });
    return z.NEVER;
  });

const months = (t: Translate) =>
  z
    .string()
    .trim()
    .refine((text) => /^\d+$/.test(text) && Number(text) <= 24, {
      error: t("months"),
    })
    .transform(Number);

export const probationValues = (settings: HrmSettings) => ({
  probation_months: String(settings.probation_months),
  probation_extension_months: String(settings.probation_extension_months),
  confirmation_reminder_days: settings.confirmation_reminder_days.join(", "),
  contract_reminder_days: settings.contract_reminder_days.join(", "),
});

export const probationSchema = (t: Translate) =>
  z.object({
    probation_months: months(t),
    probation_extension_months: months(t),
    confirmation_reminder_days: dayList(t),
    contract_reminder_days: dayList(t),
  });

export const codePatternSchema = (t: Translate) =>
  z.object({
    employee_code_pattern: z
      .string()
      .trim()
      .max(32, { error: t("tooLong") })
      .refine(
        (value) => PATTERN.test(value) && value.match(/\{seq/g)?.length === 1,
        { error: t("pattern") }
      ),
    email_document_reminders: z.boolean(),
  });

export const customFieldValues = (field?: CustomField) => ({
  label: field?.label ?? "",
  type: field?.type ?? ("text" as CustomField["type"]),
  options: field?.options.join("\n") ?? "",
  required: field?.required ?? false,
  section: field?.section ?? "",
  sort: String(field?.sort ?? 0),
});

export const customFieldSchema = (t: Translate) => {
  const r = hrmRules(t);
  return z
    .object({
      label: r.text,
      type: z.enum(CUSTOM_FIELD_TYPES),
      options: z.string().transform((text) => [
        ...new Set(
          text
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean)
        ),
      ]),
      required: z.boolean(),
      section: z
        .string()
        .trim()
        .max(120, { error: t("tooLong") }),
      sort: r.wholeNumber(1000),
    })
    .refine(({ type, options }) => type !== "select" || options.length > 0, {
      path: ["options"],
      error: t("options"),
    });
};

export const documentTypeValues = (type?: DocumentType) => ({
  name: type?.name ?? "",
  requires_number: type?.requires_number ?? false,
  requires_expiry: type?.requires_expiry ?? false,
  reminder_days: (type?.reminder_days ?? [30, 7, 0]).join(", "),
});

export const documentTypeSchema = (t: Translate) =>
  z.object({
    name: hrmRules(t).text,
    requires_number: z.boolean(),
    requires_expiry: z.boolean(),
    reminder_days: dayList(t),
  });
