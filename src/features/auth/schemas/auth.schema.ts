import { z } from "zod";

import { rules, type Translate } from "@/lib/validation";

export const loginSchema = (t: Translate) =>
  z.object({
    identifier: z
      .string()
      .trim()
      .min(1, { error: t("required") }),
    password: rules(t).password,
  });

export const codeSchema = (t: Translate) =>
  z.object({ code: z.string().regex(/^\d{6}$/, { error: t("code") }) });

export const registerSchema = (t: Translate) => {
  const { text, email, phone, newPassword, terms } = rules(t);
  return z.object({
    company_name: text,
    name: text,
    email,
    phone: phone.transform((value) => value ?? undefined),
    password: newPassword,
    accept_terms: terms,
  });
};

export const forgotPasswordSchema = (t: Translate) =>
  z.object({ email: rules(t).email });

export const resetPasswordSchema = (t: Translate) =>
  z.object({ password: rules(t).newPassword });

/** Somebody who already has an account leaves the password empty. */
export const acceptInviteSchema = (t: Translate) => {
  const { newPassword, terms } = rules(t);
  return z.object({
    password: z.union([z.literal(""), newPassword]),
    accept_terms: terms,
  });
};

export const changePasswordSchema = (t: Translate) => {
  const { password, newPassword } = rules(t);
  return z.object({ current_password: password, new_password: newPassword });
};
