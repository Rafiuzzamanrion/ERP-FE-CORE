"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { CompanyMenu } from "@/components/layout/company-menu";
import {
  useSession,
  useSessionStore,
} from "@/components/providers/session-provider";
import { errorKey } from "@/lib/error-messages";
import { toast } from "@/lib/toast";
import { baseApi } from "@/redux/base-api";
import { useAppDispatch } from "@/redux/hooks";

export function TenantSwitcher() {
  const t = useTranslations();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const store = useSessionStore();
  const { tenantId, tenants } = useSession();
  const [isSwitching, setIsSwitching] = useState(false);

  const switchTo = async (id: string) => {
    if (id === tenantId) return;
    setIsSwitching(true);
    try {
      const code = await store.switchTenant(id);
      if (code) {
        toast.error(t(`errors.${errorKey(code)}`));
        return;
      }
      // Nothing of the other company may stay on the screen.
      dispatch(baseApi.util.resetApiState());
      router.push("/app");
      router.refresh();
      const name = tenants.find((tenant) => tenant.id === id)?.name ?? "";
      toast.success(t("shell.switched", { name }));
    } catch {
      toast.error(t("errors.NETWORK_ERROR"));
    } finally {
      setIsSwitching(false);
    }
  };

  if (tenants.length === 0) return null;
  return (
    <CompanyMenu
      companies={tenants}
      currentId={tenantId}
      isSwitching={isSwitching}
      onSwitch={(id) => void switchTo(id)}
    />
  );
}
