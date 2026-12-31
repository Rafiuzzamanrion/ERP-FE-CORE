"use client";

import { useTranslations } from "next-intl";
import { LuTriangleAlert } from "react-icons/lu";

import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useLabel } from "@/hooks/use-label";
import { formatCalendarDate } from "@/lib/date";
import { errorKey } from "@/lib/error-messages";

import type { LifecycleAction, LifecycleChange } from "../types/hrm.types";

const TONES: Record<LifecycleAction["status"], StatusTone> = {
  draft: "neutral",
  pending_approval: "warning",
  approved: "info",
  rejected: "destructive",
  cancelled: "neutral",
  applied: "success",
};

export function LifecycleStatusBadge({
  status,
}: {
  status: LifecycleAction["status"];
}) {
  const t = useTranslations("hrm.lifecycle.status");
  return <StatusBadge tone={TONES[status]}>{t(status)}</StatusBadge>;
}

/** Says a change in words, such as "Officer → Manager". */
export function useChangeText() {
  const t = useTranslations("approvals");
  const types = useTranslations("hrm.types");
  const label = useLabel();
  return ({ key, kind, before, value }: LifecycleChange) => {
    const show = (item: string | null) => {
      if (item === null) return t("nothing");
      if (kind === "date") return formatCalendarDate(item);
      return kind === "employment_type"
        ? types(item as Parameters<typeof types>[0])
        : item;
    };
    return {
      label: label("facts", key),
      value: t("factChange", { before: show(before), after: show(value) }),
    };
  };
}

/** Why an approved change could not be applied. It is tried again every night. */
export function LifecycleProblem({ code }: { code: string | null }) {
  const t = useTranslations("hrm.lifecycle");
  const te = useTranslations("errors");
  if (!code) return null;
  return (
    <Alert variant="destructive">
      <LuTriangleAlert aria-hidden />
      <AlertDescription>
        {t("problem", { reason: te(errorKey(code)) })}
      </AlertDescription>
    </Alert>
  );
}
