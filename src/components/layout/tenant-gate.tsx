"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { LuBuilding2, LuCirclePause } from "react-icons/lu";

import { useSession } from "@/components/providers/session-provider";
import { EmptyState } from "@/components/shared/empty-state";

/** Explains why there is nothing to see without a company, or in a suspended one. */
export function TenantGate({ children }: { children: ReactNode }) {
  const t = useTranslations("shell");
  const { tenantId, tenants } = useSession();
  const tenant = tenants.find(({ id }) => id === tenantId);
  if (!tenant) {
    return (
      <EmptyState
        icon={LuBuilding2}
        title={t("noTenantTitle")}
        description={t("noTenantDescription")}
      />
    );
  }
  if (tenant.suspended) {
    return (
      <EmptyState
        icon={LuCirclePause}
        title={t("suspendedTitle")}
        description={t("suspendedDescription")}
      />
    );
  }
  return children;
}
