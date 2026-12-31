"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { toApiError } from "@/lib/error-messages";

import { ErrorState } from "../error-state";

interface ListErrorProps {
  error: unknown;
  onRetry?: () => void;
  /** Takes the filters out of the address. */
  onClear: () => void;
}

/** Why a list could not be read. Inside the box of the list. */
export function ListError({ error, onRetry, onClear }: ListErrorProps) {
  const t = useTranslations();
  if (toApiError(error).code === "VALIDATION_ERROR") {
    return (
      <ErrorState
        className="border-none"
        title={t("states.filterTitle")}
        description={t("states.filterDescription")}
        action={<Button onClick={onClear}>{t("common.clearFilters")}</Button>}
      />
    );
  }
  return <ErrorState className="border-none" error={error} onRetry={onRetry} />;
}
