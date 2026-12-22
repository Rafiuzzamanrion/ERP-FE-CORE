"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LuBuilding2, LuChevronsUpDown } from "react-icons/lu";

import {
  useSession,
  useSessionStore,
} from "@/components/providers/session-provider";
import { LoadingButton } from "@/components/shared/loading-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  const current = tenants.find(({ id }) => id === tenantId);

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
  if (tenants.length === 1 && current) {
    return (
      <span className="flex min-w-0 items-center gap-2 px-2 text-sm font-medium">
        <LuBuilding2 className="size-4 shrink-0" aria-hidden />
        <span className="truncate">{current.name}</span>
      </span>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <LoadingButton
          variant="ghost"
          isLoading={isSwitching}
          className="min-w-0 shrink px-2"
          aria-label={
            current
              ? t("shell.currentTenant", { name: current.name })
              : t("shell.switchTenant")
          }
        >
          <LuBuilding2 aria-hidden />
          <span className="truncate">
            {current?.name ?? t("shell.switchTenant")}
          </span>
          <LuChevronsUpDown aria-hidden />
        </LoadingButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-w-72">
        <DropdownMenuLabel>{t("shell.switchTenant")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={tenantId ?? ""}
          onValueChange={(id) => void switchTo(id)}
        >
          {tenants.map((tenant) => (
            <DropdownMenuRadioItem key={tenant.id} value={tenant.id}>
              <span className="truncate">{tenant.name}</span>
              {tenant.suspended ? (
                <span className="ms-auto text-xs text-muted-foreground">
                  {t("shell.suspended")}
                </span>
              ) : null}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
