"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { LuMailCheck } from "react-icons/lu";

import { EmptyState } from "@/components/shared/empty-state";
import { FormAlert } from "@/components/shared/form/form-alert";
import { FormInput } from "@/components/shared/form/form-input";
import { LoadingButton } from "@/components/shared/loading-button";
import { FieldGroup } from "@/components/ui/field";
import { applyApiError } from "@/lib/error-messages";

import { useForgotPasswordMutation } from "../auth.api";
import { forgotPasswordSchema } from "../schemas/auth.schema";
import { AuthCard } from "./auth-card";
import { TextLink } from "./text-link";

export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const [send, { isLoading, isSuccess }] = useForgotPasswordMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(forgotPasswordSchema(tv)),
    defaultValues: { email: "" },
  });

  const submit = handleSubmit(async (values) => {
    setAlert(null);
    const { error } = await send(values);
    if (error) {
      setAlert(applyApiError(error, { fields: ["email"], setError, t: te }));
    }
  });

  const back = <TextLink href="/login">{t("twoFactor.back")}</TextLink>;
  if (isSuccess) {
    return (
      <EmptyState
        icon={LuMailCheck}
        title={t("forgot.sentTitle")}
        description={t("forgot.sentDescription")}
        action={back}
      />
    );
  }
  return (
    <AuthCard
      title={t("forgot.title")}
      description={t("forgot.description")}
      footer={back}
    >
      <form onSubmit={submit} noValidate>
        <FieldGroup className="gap-5">
          <FormAlert message={alert} />
          <FormInput
            control={control}
            name="email"
            type="email"
            label={t("fields.email")}
            autoComplete="email"
            required
          />
          <LoadingButton type="submit" isLoading={isLoading}>
            {t("forgot.submit")}
          </LoadingButton>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
