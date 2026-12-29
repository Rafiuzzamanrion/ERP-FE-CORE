"use client";

import { useState, type ReactNode } from "react";
import { LuBell, LuCalendarDays, LuUsers, LuWallet } from "react-icons/lu";

import { Brand } from "@/components/layout/brand";
import { CommandSearch } from "@/components/layout/command-search";
import { CompanyMenu } from "@/components/layout/company-menu";
import { ModuleSwitcher } from "@/components/layout/module-switcher";
import { PlaceholderPage } from "@/components/layout/placeholder-page";
import { ShellMain } from "@/components/layout/shell-main";
import { ShellProvider } from "@/components/layout/shell-provider";
import { SidebarFrame } from "@/components/layout/sidebar-frame";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { TopbarFrame } from "@/components/layout/topbar-frame";
import { AvatarWithName } from "@/components/shared/avatar-with-name";
import { IconButton } from "@/components/shared/icon-button";
import type { ModuleCode } from "@/types/roles";
import { toast } from "@/lib/toast";

import { Demo, Group } from "./parts";

const companies = [
  { id: "dev-company", name: "Dev Company", detail: "Dhaka · 128 people" },
  { id: "padma", name: "Padma Traders", suspended: true },
];

const sections = [
  {
    key: "people",
    label: "People",
    items: [
      {
        key: "staff",
        label: "Employees",
        href: "/dev/ui",
        icon: LuUsers,
        isActive: true,
      },
      {
        key: "payroll",
        label: "Payroll",
        href: "/dev/ui",
        icon: LuWallet,
        count: 3,
      },
    ],
  },
] as const;

/** Holds the floating sidebar inside a box: a transform keeps "fixed" things in. */
function Box({ children }: { children: ReactNode }) {
  return (
    <div className="h-svh transform-gpu overflow-hidden rounded-xl border bg-background">
      {children}
    </div>
  );
}

export function Layout() {
  const [companyId, setCompanyId] = useState("dev-company");
  const [module, setModule] = useState<ModuleCode>("hrm");
  return (
    <Group
      id="layout"
      title="Layout"
      description="AppShell, AppSidebar, Topbar and TenantGate need a session: they fill these parts, and TenantGate shows an EmptyState."
    >
      <Demo name="layout/brand, layout/theme-toggle">
        <Brand />
        <ThemeToggle />
      </Demo>
      <Box>
        <ShellProvider>
          <SidebarFrame
            homeHref="/dev/ui"
            company={
              <CompanyMenu
                companies={companies}
                currentId={companyId}
                onSwitch={setCompanyId}
              />
            }
            modules={
              <ModuleSwitcher
                owned={["hrm", "crm"]}
                picked={module}
                onPick={setModule}
              />
            }
            sections={sections.map((section) => ({
              ...section,
              items: [...section.items],
            }))}
            notice={{
              icon: LuCalendarDays,
              title: "Payday in 15 days",
              text: "Bank files must reach banks by 5 January.",
            }}
            person={
              <AvatarWithName
                variant="self"
                name="Sadia Karim"
                detail="HR manager"
              />
            }
          />
          <ShellMain
            topbar={
              <TopbarFrame crumbs={[{ label: "HRM" }, { label: "Employees" }]}>
                <CommandSearch
                  sections={sections.map(({ key, label, items }) => ({
                    key,
                    label,
                    items: items.map((item) => ({
                      ...item,
                      onSelect: () => void toast.info(item.label),
                    })),
                  }))}
                />
                <IconButton
                  variant="outline"
                  label="Notifications, 3 new"
                  hasDot
                >
                  <LuBell />
                </IconButton>
              </TopbarFrame>
            }
          >
            <PlaceholderPage page="dashboard" />
          </ShellMain>
        </ShellProvider>
      </Box>
    </Group>
  );
}
