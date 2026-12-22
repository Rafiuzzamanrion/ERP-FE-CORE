"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { LuLogIn } from "react-icons/lu";

import { FormAlert } from "@/components/shared/form/form-alert";
import { FormInput } from "@/components/shared/form/form-input";
import { LoadingButton } from "@/components/shared/loading-button";
import { Button } from "@/components/ui/button";
import { FieldGroup, FieldSeparator } from "@/components/ui/field";
import { signInWithGoogle, signInWithPassword } from "@/lib/auth-client";
import { errorKey } from "@/lib/error-messages";
import { safeNext } from "@/lib/routing";

import { saveChallenge } from "../hooks/use-pending-challenge";
import { loginSchema } from "../schemas/auth.schema";
import { TextLink } from "./text-link";

interface LoginFormProps {
  next: string | null;
  isGoogleEnabled: boolean;
  /** A code from Auth.js or the backend, after a failed Google sign-in. */
  initialError?: string;
}

export function LoginForm({
  next,
  isGoogleEnabled,
  initialError,
}: LoginFormProps) {
  const t = useTranslations();
  const tv = useTranslations("validation");
  const router = useRouter();
  const [alert, setAlert] = useState(
    initialError ? t(`errors.${errorKey(initialError)}`) : null
  );
  const [isLeaving, setIsLeaving] = useState(false);
  const { control, handleSubmit, formState, resetField } = useForm({
    resolver: zodResolver(loginSchema(tv)),
    defaultValues: { identifier: "", password: "" },
  });
  const { isSubmitting } = formState;

  const submit = handleSubmit(async ({ identifier, password }) => {
    setAlert(null);
    const result = await signInWithPassword(identifier, password);
    if (result.status === "refused") {
      setAlert(t(`errors.${errorKey(result.code)}`));
      resetField("password");
      return;
    }
    setIsLeaving(true);
    if (result.status === "two_factor") {
      saveChallenge({ ...result.challenge, next });
      router.push("/two-factor");
    } else {
      router.replace(safeNext(next) ?? "/");
    }
  });

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup className="gap-5">
        <FormAlert message={alert} />
        <FormInput
          control={control}
          name="identifier"
          label={t("auth.fields.identifier")}
          autoComplete="username"
          required
        />
        <div className="space-y-2">
          <FormInput
            control={control}
            name="password"
            type="password"
            label={t("auth.fields.password")}
            autoComplete="current-password"
            required
          />
          <TextLink href="/forgot-password">{t("auth.login.forgot")}</TextLink>
        </div>
        <LoadingButton type="submit" isLoading={isSubmitting || isLeaving}>
          {t("auth.login.submit")}
        </LoadingButton>
        {isGoogleEnabled ? (
          <>
            <FieldSeparator>{t("auth.login.or")}</FieldSeparator>
            <Button
              type="button"
              variant="outline"
              onClick={() => void signInWithGoogle()}
            >
              <LuLogIn aria-hidden />
              {t("auth.login.google")}
            </Button>
          </>
        ) : null}
      </FieldGroup>
    </form>
  );
}
