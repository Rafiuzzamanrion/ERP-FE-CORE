"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useSessionStore } from "@/components/providers/session-provider";
import { FormAlert } from "@/components/shared/form/form-alert";
import { FormInput } from "@/components/shared/form/form-input";
import { LoadingButton } from "@/components/shared/loading-button";
import { FieldGroup } from "@/components/ui/field";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";
import { baseApi } from "@/redux/base-api";
import { useAppDispatch } from "@/redux/hooks";

import { useChangePasswordMutation } from "../auth.api";
import { changePasswordSchema } from "../schemas/auth.schema";

export function PasswordForm() {
  const t = useTranslations("account");
  const ta = useTranslations("auth");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const store = useSessionStore();
  const dispatch = useAppDispatch();
  const [alert, setAlert] = useState<string | null>(null);
  const [change, { isLoading }] = useChangePasswordMutation();
  const { control, handleSubmit, setError, reset } = useForm({
    resolver: zodResolver(changePasswordSchema(tv)),
    defaultValues: { current_password: "", new_password: "" },
  });

  const submit = handleSubmit(async (values) => {
    setAlert(null);
    const { error } = await change(values);
    if (error) {
      setAlert(
        applyApiError(error, {
          fields: ["current_password", "new_password"],
          setError,
          t: te,
        })
      );
      return;
    }
    reset();
    toast.success(t("passwordChanged"));
    // The old access token stopped working (ADR-022). If this fails, the next request
    // renews the session.
    await store.refresh().catch(() => null);
    dispatch(baseApi.util.invalidateTags(["Session"]));
  });

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup className="gap-5">
        <FormAlert message={alert} />
        <FormInput
          control={control}
          name="current_password"
          type="password"
          label={t("fields.currentPassword")}
          autoComplete="current-password"
          required
        />
        <FormInput
          control={control}
          name="new_password"
          type="password"
          label={ta("fields.newPassword")}
          hint={ta("hints.password")}
          autoComplete="new-password"
          required
        />
        <LoadingButton
          type="submit"
          isLoading={isLoading}
          className="self-start"
        >
          {t("changePassword")}
        </LoadingButton>
      </FieldGroup>
    </form>
  );
}
