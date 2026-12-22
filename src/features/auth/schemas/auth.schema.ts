import { z } from "zod";

import { toE164 } from "@/lib/phone";

import type messages from "../../../../messages/en.json";

type Translate = (key: keyof typeof messages.validation) => string;

/** The same limits as the backend. bcrypt reads no more than 72 bytes. */
const PASSWORD_MIN = 10;
const PASSWORD_MAX_BYTES = 72;

const bytes = (text: string) => new TextEncoder().encode(text).length;

const parts = (t: Translate) => ({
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
  newPassword: z
    .string()
    .min(PASSWORD_MIN, { error: t("passwordMin") })
    .refine((value) => bytes(value) <= PASSWORD_MAX_BYTES, {
      error: t("passwordMax"),
    }),
  terms: z.boolean().refine((value) => value, { error: t("terms") }),
});

export const loginSchema = (t: Translate) =>
  z.object({
    identifier: z
      .string()
      .trim()
      .min(1, { error: t("required") }),
    password: z.string().min(1, { error: t("required") }),
  });

export const codeSchema = (t: Translate) =>
  z.object({ code: z.string().regex(/^\d{6}$/, { error: t("code") }) });

export const registerSchema = (t: Translate) => {
  const { text, email, newPassword, terms } = parts(t);
  return z.object({
    company_name: text,
    name: text,
    email,
    phone: z.string().transform((value, context) => {
      if (!value.trim()) return undefined;
      const number = toE164(value);
      if (number) return number;
      context.addIssue({ code: "custom", message: t("phone") });
      return z.NEVER;
    }),
    password: newPassword,
    accept_terms: terms,
  });
};

export const forgotPasswordSchema = (t: Translate) =>
  z.object({ email: parts(t).email });

export const resetPasswordSchema = (t: Translate) =>
  z.object({ password: parts(t).newPassword });

/** Somebody who already has an account leaves the password empty. */
export const acceptInviteSchema = (t: Translate) => {
  const { newPassword, terms } = parts(t);
  return z.object({
    password: z.union([z.literal(""), newPassword]),
    accept_terms: terms,
  });
};
