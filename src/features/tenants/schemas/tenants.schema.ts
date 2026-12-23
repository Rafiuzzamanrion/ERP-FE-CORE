import { z } from "zod";

import { toPoisha } from "@/lib/money";
import { rules, type Translate } from "@/lib/validation";

export const companySchema = (t: Translate) =>
  z.object({
    name: rules(t).text,
    timezone: z.string(),
    locale: z.string(),
  });

export const suspendSchema = (t: Translate) =>
  z.object({
    reason: z
      .string()
      .trim()
      .min(3, { error: t("reason") })
      .max(255, { error: t("tooLong") }),
  });

export const changePlanSchema = (t: Translate) =>
  z.object({ plan_code: z.string().min(1, { error: t("required") }) });

export const planSchema = (t: Translate) => {
  /** Text, because an empty number field has a meaning here. */
  const wholeNumber = (max: number) =>
    z
      .string()
      .trim()
      .regex(/^\d{1,9}$/, { error: t("wholeNumber") })
      .transform(Number)
      .refine((value) => value >= 1 && value <= max, {
        error: t("outOfRange"),
      });
  const nothing = z
    .string()
    .trim()
    .length(0)
    .transform(() => null);
  return z.object({
    name: rules(t).text,
    price: z.string().transform((value, context) => {
      if (!value.trim()) return null;
      const poisha = toPoisha(value);
      if (poisha !== null && poisha <= 10 ** 12) return poisha;
      context.addIssue({ code: "custom", message: t("money") });
      return z.NEVER;
    }),
    period_days: wholeNumber(3660),
    max_users: z.string().pipe(z.union([nothing, wholeNumber(1_000_000)])),
    module_codes: z.array(z.string()),
  });
};
