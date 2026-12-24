"use client";

import { useTranslations } from "next-intl";

import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";

import type {
  TenantDetail,
  TenantModule,
  TenantStatus,
} from "../types/tenants.types";

export function TenantStatusBadge({ status }: { status: TenantStatus }) {
  const t = useTranslations("tenants.statuses");
  return (
    <StatusBadge tone={status === "active" ? "success" : "destructive"}>
      {t(status)}
    </StatusBadge>
  );
}

type SubscriptionStatus = TenantDetail["subscription"]["status"];

const SUBSCRIPTION_TONES: Record<SubscriptionStatus, StatusTone> = {
  trialing: "info",
  active: "success",
  past_due: "warning",
  cancelled: "neutral",
};

export function SubscriptionBadge({ status }: { status: SubscriptionStatus }) {
  const t = useTranslations("tenants.subscriptionStatuses");
  return (
    <StatusBadge tone={SUBSCRIPTION_TONES[status]}>{t(status)}</StatusBadge>
  );
}

export type ModuleState = "active" | "expired" | "revoked" | "none";

export function moduleStateOf(
  module: TenantModule | undefined,
  now = Date.now()
): ModuleState {
  if (!module) return "none";
  if (module.status === "revoked") return "revoked";
  return module.valid_until && Date.parse(module.valid_until) <= now
    ? "expired"
    : "active";
}

const MODULE_TONES: Record<ModuleState, StatusTone> = {
  active: "success",
  expired: "warning",
  revoked: "neutral",
  none: "neutral",
};

export function ModuleBadge({ state }: { state: ModuleState }) {
  const t = useTranslations("tenants.moduleStates");
  return <StatusBadge tone={MODULE_TONES[state]}>{t(state)}</StatusBadge>;
}
