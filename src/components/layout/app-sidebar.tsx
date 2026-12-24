"use client";

import { useSession } from "@/components/providers/session-provider";
import { UserMenu } from "@/features/auth/components/user-menu";
import { TenantSwitcher } from "@/features/tenants/components/tenant-switcher";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { setModule } from "@/redux/slices/ui.slice";

import { ModuleSwitcher } from "./module-switcher";
import { SidebarFrame } from "./sidebar-frame";
import { useShellNav, type Area } from "./use-shell-nav";

export function AppSidebar({ area }: { area: Area }) {
  const { tenantId, modules } = useSession();
  const { sections } = useShellNav(area);
  const dispatch = useAppDispatch();
  const picked = useAppSelector((state) => state.ui.module);
  const isPlatform = area === "platform";
  return (
    <SidebarFrame
      homeHref={isPlatform ? "/platform" : "/app"}
      company={isPlatform ? null : <TenantSwitcher />}
      modules={
        isPlatform || !tenantId ? null : (
          <ModuleSwitcher
            owned={modules}
            picked={picked}
            onPick={(code) => dispatch(setModule(code))}
          />
        )
      }
      sections={sections}
      person={
        <UserMenu
          accountHref={
            isPlatform ? "/platform/account" : "/app/settings/account"
          }
        />
      }
    />
  );
}
