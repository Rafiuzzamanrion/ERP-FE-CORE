"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormAlert } from "@/components/shared/form/form-alert";
import { FormInput } from "@/components/shared/form/form-input";
import { LoadingButton } from "@/components/shared/loading-button";
import { FieldGroup } from "@/components/ui/field";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

import { useResetPasswordMutation } from "../auth.api";
import { resetPasswordSchema } from "../schemas/auth.schema";
import { AuthCard } from "./auth-card";
import { LinkGate } from "./link-gate";
import { TextLink } from "./text-link";

function PasswordForm({ token }: { token: string }) {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const router = useRouter();
  const [alert, setAlert] = useState<string | null>(null);
  const [reset, { isLoading, isSuccess }] = useResetPasswordMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(resetPasswordSchema(tv)),
    defaultValues: { password: "" },
  });

  const submit = handleSubmit(async ({ password }) => {
    setAlert(null);
    const { error } = await reset({ token, password });
    if (error) {
      setAlert(applyApiError(error, { fields: ["password"], setError, t: te }));
      return;
    }
    toast.success(t("reset.done"));
    router.replace("/login");
  });

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup className="gap-5">
        <FormAlert message={alert} />
        <FormInput
          control={control}
          name="password"
          type="password"
          label={t("fields.newPassword")}
          hint={t("hints.password")}
          autoComplete="new-password"
          required
        />
        <LoadingButton type="submit" isLoading={isLoading || isSuccess}>
          {t("reset.submit")}
        </LoadingButton>
      </FieldGroup>
    </form>
  );
}

export function ResetPasswordForm() {
  const t = useTranslations("auth");
  return (
    <LinkGate
      action={
        <TextLink href="/forgot-password">{t("requestNewLink")}</TextLink>
      }
    >
      {(token) => (
        <AuthCard
          title={t("reset.title")}
          description={t("reset.description")}
          footer={<TextLink href="/login">{t("twoFactor.back")}</TextLink>}
        >
          <PasswordForm token={token} />
        </AuthCard>
      )}
    </LinkGate>
  );
}
