import { z } from "zod";

import { toE164 } from "@/lib/phone";

import type messages from "../../messages/en.json";

export type Translate = (key: keyof typeof messages.validation) => string;

/** The same limits as the backend. bcrypt reads no more than 72 bytes. */
const PASSWORD_MIN = 10;
const PASSWORD_MAX_BYTES = 72;

const bytes = (text: string) => new TextEncoder().encode(text).length;

/** The fields that several forms share. */
export const rules = (t: Translate) => ({
  text: z
    .string()
    .trim()
    .min(1, { error: t("required") })
    .max(120, { error: t("tooLong") }),
  email: z
    .string()
    .trim()
    .min(1, { error: t("required") })
    .pipe(z.email({ error: t("email") })),
  password: z.string().min(1, { error: t("required") }),
  newPassword: z
    .string()
    .min(PASSWORD_MIN, { error: t("passwordMin") })
    .refine((value) => bytes(value) <= PASSWORD_MAX_BYTES, {
      error: t("passwordMax"),
    }),
  /** Empty becomes null. */
  phone: z.string().transform((value, context) => {
    if (!value.trim()) return null;
    const number = toE164(value);
    if (number) return number;
    context.addIssue({ code: "custom", message: t("phone") });
    return z.NEVER;
  }),
  terms: z.boolean().refine((value) => value, { error: t("terms") }),
});
