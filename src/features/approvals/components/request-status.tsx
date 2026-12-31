"use client";

import { useTranslations } from "next-intl";

import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";

import type { RequestStatus } from "../types/approvals.types";

const TONES: Record<RequestStatus, StatusTone> = {
  pending: "warning",
  approved: "success",
  rejected: "destructive",
  withdrawn: "neutral",
  cancelled: "neutral",
};

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const t = useTranslations("approvals.status");
  return <StatusBadge tone={TONES[status]}>{t(status)}</StatusBadge>;
}
