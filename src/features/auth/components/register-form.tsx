"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { FormAlert } from "@/components/shared/form/form-alert";
import { FormCheckbox } from "@/components/shared/form/form-checkbox";
import { FormInput } from "@/components/shared/form/form-input";
import { FormPhone } from "@/components/shared/form/form-phone";
import { LoadingButton } from "@/components/shared/loading-button";
import { FieldGroup } from "@/components/ui/field";
import { applyApiError } from "@/lib/error-messages";

import { useRegisterMutation } from "../auth.api";
import { saveChallenge } from "../hooks/use-pending-challenge";
import { registerSchema } from "../schemas/auth.schema";

type Schema = ReturnType<typeof registerSchema>;

export function RegisterForm() {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const router = useRouter();
  const [alert, setAlert] = useState<string | null>(null);
  const [register, { isLoading, isSuccess }] = useRegisterMutation();
  const { control, handleSubmit, setError } = useForm<
    z.input<Schema>,
    unknown,
    z.output<Schema>
  >({
    resolver: zodResolver(registerSchema(tv)),
    defaultValues: {
      company_name: "",
      name: "",
      email: "",
      phone: "",
      password: "",
      accept_terms: false,
    },
  });

  const submit = handleSubmit(async (values) => {
    setAlert(null);
    const result = await register({ ...values, accept_terms: true });
    if (result.error) {
      setAlert(
        applyApiError(result.error, {
          fields: [
            "company_name",
            "name",
            "email",
            "phone",
            "password",
            "accept_terms",
          ],
          setError,
          t: te,
        })
      );
      return;
    }
    // An owner always signs in with a code, which also proves the email address.
    saveChallenge({
      id: result.data.challenge_id,
      emailHint: result.data.email_hint,
      next: null,
    });
    router.push("/two-factor");
  });

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup className="gap-5">
        <FormAlert message={alert} />
        <FormInput
          control={control}
          name="company_name"
          label={t("fields.companyName")}
          autoComplete="organization"
          required
        />
        <FormInput
          control={control}
          name="name"
          label={t("fields.name")}
          autoComplete="name"
          required
        />
        <FormInput
          control={control}
          name="email"
          type="email"
          label={t("fields.email")}
          autoComplete="email"
          required
        />
        <FormPhone
          control={control}
          name="phone"
          label={t("fields.phone")}
          hint={t("hints.phone")}
        />
        <FormInput
          control={control}
          name="password"
          type="password"
          label={t("fields.password")}
          hint={t("hints.password")}
          autoComplete="new-password"
          required
        />
        <FormCheckbox
          control={control}
          name="accept_terms"
          label={t("register.terms")}
          required
        />
        <LoadingButton type="submit" isLoading={isLoading || isSuccess}>
          {t("register.submit")}
        </LoadingButton>
      </FieldGroup>
    </form>
  );
}
