"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { useSession } from "@/components/providers/session-provider";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { findNavItem } from "@/config/nav";
import { SessionSync } from "@/features/auth/components/session-sync";
import { UserMenu } from "@/features/auth/components/user-menu";
import { NotificationsBell } from "@/features/notifications/components/notifications-bell";
import { TenantSwitcher } from "@/features/tenants/components/tenant-switcher";

import type { Area } from "./app-sidebar";
import { ThemeToggle } from "./theme-toggle";

export function Topbar({ area }: { area: Area }) {
  const t = useTranslations("nav");
  const { tenantId, tenants } = useSession();
  const item = findNavItem(usePathname());
  const tenant = tenants.find(({ id }) => id === tenantId);

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3 sm:px-4">
      <SidebarTrigger aria-label={t("toggle")} />
      <Separator orientation="vertical" className="h-5!" />
      {item ? (
        <Breadcrumb aria-label={t("breadcrumb")} className="hidden sm:block">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>{t(`items.${item.key}`)}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      ) : null}
      <div className="ms-auto flex min-w-0 items-center gap-1">
        {area === "tenant" ? <TenantSwitcher /> : null}
        {/* In a company, notifications belong to that company. */}
        {area === "platform" || (tenant && !tenant.suspended) ? (
          <NotificationsBell area={area} />
        ) : null}
        <ThemeToggle />
        <SessionSync />
        <UserMenu
          accountHref={
            area === "platform" ? "/platform/account" : "/app/settings/account"
          }
        />
      </div>
    </header>
  );
}
