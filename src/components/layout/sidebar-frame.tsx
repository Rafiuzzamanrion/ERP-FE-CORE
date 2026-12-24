"use client";

import type { Route } from "next";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { IconType } from "react-icons";

import { Card } from "@/components/ui/card";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

import { Brand } from "./brand";

export interface SidebarEntry {
  key: string;
  label: string;
  href: Route;
  icon: IconType;
  count?: number;
  isActive?: boolean;
}

export interface SidebarSection {
  key: string;
  label: string;
  items: SidebarEntry[];
}

interface SidebarFrameProps {
  homeHref: Route;
  /** Under the logo: the company, then its modules. */
  company?: ReactNode;
  modules?: ReactNode;
  sections: SidebarSection[];
  /** One short message above the person. The rail has no room for it. */
  notice?: { title: string; text: string; icon?: IconType };
  /** The person who is signed in. */
  person?: ReactNode;
}

const MAX_COUNT = 999;

/** The look of the sidebar. It gets everything that it shows. */
export function SidebarFrame({
  homeHref,
  company,
  modules,
  sections,
  notice,
  person,
}: SidebarFrameProps) {
  const t = useTranslations("nav");
  // A phone shows the names. A hidden tooltip would take the first Escape there.
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <Sidebar variant="floating" collapsible="icon">
      <SidebarHeader className="gap-3 px-3.5 pt-4 group-data-[collapsible=icon]:items-center">
        <Link href={homeHref} className="mb-1 rounded-md">
          <Brand />
        </Link>
        {company}
        {modules ? (
          <div className="group-data-[collapsible=icon]:hidden">{modules}</div>
        ) : null}
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label={t("label")}>
          {sections.map((section) => (
            <SidebarGroup key={section.key} className="px-3.5 py-1.5">
              <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5 group-data-[collapsible=icon]:items-center">
                  {section.items.map((item) => (
                    <SidebarMenuItem key={item.key}>
                      <SidebarMenuButton
                        asChild
                        isActive={item.isActive}
                        tooltip={isMobile ? undefined : item.label}
                      >
                        <Link
                          href={item.href}
                          aria-current={item.isActive ? "page" : undefined}
                          onClick={() => setOpenMobile(false)}
                        >
                          <item.icon aria-hidden />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                      {item.count ? (
                        <SidebarMenuBadge>
                          {item.count > MAX_COUNT
                            ? `${MAX_COUNT}+`
                            : item.count}
                        </SidebarMenuBadge>
                      ) : null}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      {notice || person ? (
        <SidebarFooter className="gap-3 px-3.5 pb-4 group-data-[collapsible=icon]:items-center">
          {notice ? (
            <Card className="gap-1 rounded-md border-sidebar-border bg-sidebar-accent p-3.5 text-xs shadow-none group-data-[collapsible=icon]:hidden">
              <p className="flex items-center gap-2 text-[13px] font-semibold">
                {notice.icon ? (
                  <notice.icon className="size-4 shrink-0" aria-hidden />
                ) : null}
                {notice.title}
              </p>
              <p className="text-muted-foreground">{notice.text}</p>
            </Card>
          ) : null}
          {person}
        </SidebarFooter>
      ) : null}
      <SidebarRail className="inset-y-9" />
    </Sidebar>
  );
}
