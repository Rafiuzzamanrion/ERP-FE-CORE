"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { LuTriangleAlert } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  action?: ReactNode;
  className?: string;
}

export function ErrorState({
  title,
  description,
  onRetry,
  action,
  className,
}: ErrorStateProps) {
  const t = useTranslations();
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-4 px-6 py-14 text-center",
        className
      )}
    >
      <LuTriangleAlert className="size-10 text-destructive" aria-hidden />
      <div className="max-w-md space-y-1">
        <h2 className="text-lg font-semibold">
          {title ?? t("states.errorTitle")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {description ?? t("states.errorDescription")}
        </p>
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
