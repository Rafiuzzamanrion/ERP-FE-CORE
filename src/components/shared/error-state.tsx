"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { LuTriangleAlert } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { errorKey, isRefused, toApiError } from "@/lib/error-messages";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  /** The error of the query. Decides the text, so that a refusal is not shown as a
   * fault of the server. */
  error?: unknown;
  title?: string;
  description?: string;
  onRetry?: () => void;
  action?: ReactNode;
  className?: string;
}

export function ErrorState({
  error,
  title,
  description,
  onRetry,
  action,
  className,
}: ErrorStateProps) {
  const t = useTranslations();
  const { code } = toApiError(error);
  const isOurs = !isRefused(error) && code !== "NETWORK_ERROR";
  const reason = isOurs
    ? t("states.errorDescription")
    : t(`errors.${errorKey(code)}`);
  // With a title of its own and no error, there is no reason to give.
  const text = description ?? (title && !error ? null : reason);
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed bg-card px-6 py-14 text-center",
        className
      )}
    >
      <div className="flex size-10 items-center justify-center rounded-md bg-destructive-soft text-destructive">
        <LuTriangleAlert className="size-5" aria-hidden />
      </div>
      <div className="max-w-md space-y-1">
        <h2 className="text-base font-semibold">
          {title ?? t(isOurs ? "states.errorTitle" : "states.refusedTitle")}
        </h2>
        {text ? <p className="text-sm text-muted-foreground">{text}</p> : null}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {onRetry ? (
          <Button onClick={onRetry}>{t("common.tryAgain")}</Button>
        ) : null}
        {action}
      </div>
    </div>
  );
}
