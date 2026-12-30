import { z } from "zod";

import { toPoisha } from "@/lib/money";
import { rules, type Translate } from "@/lib/validation";

/** Of the personal numbers, without spaces and dashes. The API checks the same. */
const NUMBERS = {
  nid: [/^(\d{10}|\d{13}|\d{17})$/, "nid"],
  tin: [/^\d{12}$/, "tin"],
  bin: [/^\d{9,13}$/, "bin"],
  passport_number: [/^[A-Z0-9]{6,15}$/, "passport"],
} as const;

/** What the forms of HRM share. A field that is left empty becomes null. */
export const hrmRules = (t: Translate) => {
  const shared = rules(t);
  const optionalText = (max: number) =>
    z
      .string()
      .trim()
      .max(max, { error: t("tooLong") })
      .transform((value) => value || null);
  const required = z.string().min(1, { error: t("required") });
  /** An id, a date or a choice that may be left open. */
  const optional = z.string().transform((value) => value || null);
  return {
    ...shared,
    optionalText,
    required,
    optional,
    optionalEmail: z
      .string()
      .trim()
      .refine((value) => !value || z.email().safeParse(value).success, {
        error: t("email"),
      })
      .transform((value) => value || null),
    requiredPhone: shared.phone.transform((value, context) => {
      if (value) return value;
      context.addIssue({ code: "custom", message: t("phone") });
      return z.NEVER;
    }),
    personalNumber: (kind: keyof typeof NUMBERS) => {
      const [pattern, message] = NUMBERS[kind];
      return z
        .string()
        .transform((value) => value.replace(/[\s-]/g, "").toUpperCase())
        .refine((value) => !value || pattern.test(value), { error: t(message) })
        .transform((value) => value || null);
    },
    optionalMoney: z.string().transform((value, context) => {
      if (!value.trim()) return null;
      const poisha = toPoisha(value);
      if (poisha !== null) return poisha;
      context.addIssue({ code: "custom", message: t("money") });
      return z.NEVER;
    }),
    wholeNumber: (max: number) =>
      z
        .string()
        .trim()
        .regex(/^\d+$/, { error: t("wholeNumber") })
        .transform(Number)
        .refine((value) => value <= max, { error: t("outOfRange") }),
    address: z.object({
      line: optionalText(200),
      area: optionalText(100),
      upazila: optionalText(100),
      district: optionalText(60),
      postcode: optionalText(10),
    }),
  };
};

/** An address in a form. */
export const addressValues = (
  address?: Partial<Record<string, string | null>> | null
) => ({
  line: address?.line ?? "",
  area: address?.area ?? "",
  upazila: address?.upazila ?? "",
  district: address?.district ?? "",
  postcode: address?.postcode ?? "",
});
