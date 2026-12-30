"use client";

import { useTranslations } from "next-intl";

import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";

import type { EmployeeDocument, EmployeeStatus } from "../types/hrm.types";

const TONES: Record<EmployeeStatus, StatusTone> = {
  onboarding: "info",
  probation: "warning",
  active: "success",
  notice: "warning",
  separated: "neutral",
};

export function EmployeeStatusBadge({ status }: { status: EmployeeStatus }) {
  const t = useTranslations("hrm.status_values");
  return <StatusBadge tone={TONES[status]}>{t(status)}</StatusBadge>;
}

export function ExpiryBadge({
  document: { expiry, days_left },
}: {
  document: EmployeeDocument;
}) {
  const t = useTranslations("hrm.documents");
  if (expiry === "none") {
    return <span className="text-muted-foreground">{t("noExpiry")}</span>;
  }
  if (expiry === "expired") {
    return <StatusBadge tone="destructive">{t("expired")}</StatusBadge>;
  }
  return expiry === "expiring" ? (
    <StatusBadge tone="warning">
      {t("expiringIn", { days: days_left ?? 0 })}
    </StatusBadge>
  ) : (
    <StatusBadge tone="success">{t("valid")}</StatusBadge>
  );
}
