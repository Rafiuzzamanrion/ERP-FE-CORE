"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormAlert } from "@/components/shared/form/form-alert";
import { FormCheckbox } from "@/components/shared/form/form-checkbox";
import { FormInput } from "@/components/shared/form/form-input";
import { LoadingButton } from "@/components/shared/loading-button";
import { FieldGroup } from "@/components/ui/field";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

import { useAcceptInviteMutation } from "../auth.api";
import { acceptInviteSchema } from "../schemas/auth.schema";
import { AuthCard } from "./auth-card";
import { LinkGate } from "./link-gate";
import { TextLink } from "./text-link";

function InviteForm({ token }: { token: string }) {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const router = useRouter();
  const [alert, setAlert] = useState<string | null>(null);
  const [accept, { isLoading, isSuccess }] = useAcceptInviteMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(acceptInviteSchema(tv)),
    defaultValues: { password: "", accept_terms: false },
  });

  const submit = handleSubmit(async ({ password }) => {
    setAlert(null);
    const { error } = await accept({
      token,
      password: password || undefined,
      accept_terms: true,
    });
    if (error) {
      setAlert(
        applyApiError(error, {
          fields: ["password", "accept_terms"],
          setError,
          t: te,
        })
      );
      return;
    }
    toast.success(t("invite.done"));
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
          label={t("fields.password")}
          hint={t("invite.passwordHint")}
          autoComplete="new-password"
        />
        <FormCheckbox
          control={control}
          name="accept_terms"
          label={t("register.terms")}
          required
        />
        <LoadingButton type="submit" isLoading={isLoading || isSuccess}>
          {t("invite.submit")}
        </LoadingButton>
      </FieldGroup>
    </form>
  );
}

export function AcceptInviteForm() {
  const t = useTranslations("auth");
  return (
    <LinkGate action={<TextLink href="/login">{t("twoFactor.back")}</TextLink>}>
      {(token) => (
        <AuthCard
          title={t("invite.title")}
          description={t("invite.description")}
        >
          <InviteForm token={token} />
        </AuthCard>
      )}
    </LinkGate>
  );
}
