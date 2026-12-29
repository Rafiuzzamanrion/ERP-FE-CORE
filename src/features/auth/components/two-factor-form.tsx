"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { EmptyState } from "@/components/shared/empty-state";
import { FormAlert } from "@/components/shared/form/form-alert";
import { FormCode } from "@/components/shared/form/form-code";
import { LoadingButton } from "@/components/shared/loading-button";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { FieldGroup } from "@/components/ui/field";
import { signInWithCode } from "@/lib/auth-client";
import { errorKey, toApiError } from "@/lib/error-messages";
import { safeNext } from "@/lib/routing";
import { toast } from "@/lib/toast";

import { useResendCodeMutation } from "../auth.api";
import {
  clearChallenge,
  usePendingChallenge,
  type StoredChallenge,
} from "../hooks/use-pending-challenge";
import { codeSchema } from "../schemas/auth.schema";
import { AuthCard } from "./auth-card";
import { TextLink } from "./text-link";

function CodeForm({ challenge }: { challenge: StoredChallenge }) {
  const t = useTranslations();
  const tv = useTranslations("validation");
  const router = useRouter();
  const [alert, setAlert] = useState<string | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [resend, { isLoading: isResending }] = useResendCodeMutation();
  const { control, handleSubmit, formState, setError, setFocus, setValue } =
    useForm({
      resolver: zodResolver(codeSchema(tv)),
      defaultValues: { code: "" },
    });
  const isChecking = formState.isSubmitting || isLeaving;
  const isWrong = Boolean(formState.errors.code);

  // A disabled field cannot take the focus, so it gets it back when the check is over.
  useEffect(() => {
    if (!isChecking && isWrong) setFocus("code");
  }, [isChecking, isWrong, setFocus]);

  const submit = handleSubmit(async ({ code }) => {
    setAlert(null);
    const result = await signInWithCode(challenge.id, code);
    if (result.status === "signed_in") {
      setIsLeaving(true);
      clearChallenge();
      router.replace(safeNext(challenge.next) ?? "/");
      return;
    }
    const error = result.status === "refused" ? result.code : "UNKNOWN";
    const message = t(`errors.${errorKey(error)}`);
    if (error === "INVALID_CODE") {
      setValue("code", "");
      setError("code", { type: "server", message });
    } else {
      setAlert(message);
    }
  });

  const sendAgain = async () => {
    const result = await resend({ challenge_id: challenge.id });
    if (result.error) {
      setAlert(t(`errors.${errorKey(toApiError(result.error).code)}`));
    } else {
      toast.success(t("auth.twoFactor.resent"));
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup className="gap-5">
        <FormAlert message={alert} />
        <FormCode
          control={control}
          name="code"
          label={t("auth.fields.code")}
          onComplete={() => void submit()}
          disabled={isChecking}
          required
        />
        <LoadingButton type="submit" isLoading={isChecking}>
          {t("auth.twoFactor.submit")}
        </LoadingButton>
        <LoadingButton
          type="button"
          variant="ghost"
          isLoading={isResending}
          onClick={() => void sendAgain()}
        >
          {t("auth.twoFactor.resend")}
        </LoadingButton>
      </FieldGroup>
    </form>
  );
}

export function TwoFactorForm() {
  const t = useTranslations("auth.twoFactor");
  const challenge = usePendingChallenge();

  if (challenge === undefined) {
    return <LoadingSkeleton variant="form" count={2} />;
  }
  if (challenge === null) {
    return (
      <EmptyState
        title={t("missingTitle")}
        description={t("missingDescription")}
        action={<TextLink href="/login">{t("back")}</TextLink>}
      />
    );
  }
  return (
    <AuthCard
      title={t("title")}
      description={t("description", { email: challenge.emailHint })}
      footer={<TextLink href="/login">{t("back")}</TextLink>}
    >
      <CodeForm challenge={challenge} />
    </AuthCard>
  );
}
