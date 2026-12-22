"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { useSession } from "@/components/providers/session-provider";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { filterNav, findNavItem, nav } from "@/config/nav";

import { Brand } from "./brand";

export type Area = keyof typeof nav;

export function AppSidebar({ area }: { area: Area }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const session = useSession();
  const { setOpenMobile } = useSidebar();
  const current = findNavItem(pathname);
  const sections = filterNav(nav[area], {
    permissions:
      area === "platform"
        ? session.platformPermissions
        : Object.keys(session.permissions),
    modules: session.modules,
  });

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b">
        <Link href={area === "platform" ? "/platform" : "/app"}>
          <Brand />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label={t("label")}>
          {sections.map((section) => (
            <SidebarGroup key={section.key}>
              <SidebarGroupLabel>
                {t(`sections.${section.key}`)}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {section.items.map((item) => {
                    const isActive = item.href === current?.href;
                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          tooltip={t(`items.${item.key}`)}
                        >
                          <Link
                            href={item.href}
                            aria-current={isActive ? "page" : undefined}
                            onClick={() => setOpenMobile(false)}
                          >
                            <item.icon aria-hidden />
                            <span>{t(`items.${item.key}`)}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
