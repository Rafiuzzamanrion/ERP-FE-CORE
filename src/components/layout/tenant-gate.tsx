"use client";

import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { LuBuilding2, LuCirclePause } from "react-icons/lu";

import {
  useSession,
  useSessionStore,
} from "@/components/providers/session-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingButton } from "@/components/shared/loading-button";
import { toast } from "@/lib/toast";

/** The session says whether the company is suspended, so it has to be renewed first. */
function CheckAgain() {
  const t = useTranslations();
  const store = useSessionStore();
  const [isChecking, setIsChecking] = useState(false);
  const check = async () => {
    setIsChecking(true);
    try {
      await store.refresh();
    } catch {
      toast.error(t("errors.NETWORK_ERROR"));
    } finally {
      setIsChecking(false);
    }
  };
  return (
    <LoadingButton
      variant="outline"
      isLoading={isChecking}
      onClick={() => void check()}
    >
      {t("shell.checkAgain")}
    </LoadingButton>
  );
}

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
        action={<CheckAgain />}
      />
    );
  }
  return children;
}
