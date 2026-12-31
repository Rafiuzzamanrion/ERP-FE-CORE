import type { Route } from "next";
import type { IconType } from "react-icons";
import {
  LuBell,
  LuBriefcaseBusiness,
  LuBuilding2,
  LuCircleUser,
  LuClipboardCheck,
  LuLayers,
  LuLayoutDashboard,
  LuListChecks,
  LuNetwork,
  LuScrollText,
  LuShieldCheck,
  LuSlidersHorizontal,
  LuTrendingUp,
  LuUserCog,
  LuUsers,
} from "react-icons/lu";

import type messages from "../../messages/en.json";
import type { ModuleCode } from "@/types/roles";

export interface NavItem {
  /** Key of the label in the "nav.items" messages. */
  key: keyof typeof messages.nav.items;
  href: Route;
  icon: IconType;
  permission?: string;
  module?: ModuleCode;
  /** A number behind the name. */
  count?: "unread" | "approvals";
}

export interface NavSection {
  key: keyof typeof messages.nav.sections;
  items: NavItem[];
}

export interface Access {
  permissions: string[];
  modules: string[];
}

/** The sidebar, and also what src/proxy.ts guards. One entry covers every page below it. */
export const nav: Record<"tenant" | "platform", NavSection[]> = {
  tenant: [
    {
      key: "overview",
      items: [
        { key: "dashboard", href: "/app", icon: LuLayoutDashboard },
        {
          key: "approvals",
          href: "/app/approvals",
          icon: LuClipboardCheck,
          permission: "approvals.task.decide",
          count: "approvals",
        },
      ],
    },
    {
      key: "hrm",
      items: [
        {
          key: "employees",
          href: "/app/hrm/employees",
          icon: LuBriefcaseBusiness,
          permission: "hrm.employee.read",
          module: "hrm",
        },
        {
          key: "lifecycle",
          href: "/app/hrm/lifecycle",
          icon: LuTrendingUp,
          permission: "hrm.lifecycle.read",
          module: "hrm",
        },
        {
          key: "organization",
          href: "/app/hrm/organization",
          icon: LuNetwork,
          permission: "hrm.org.read",
          module: "hrm",
        },
        {
          key: "hrmSettings",
          href: "/app/hrm/settings",
          icon: LuSlidersHorizontal,
          permission: "hrm.settings.manage",
          module: "hrm",
        },
      ],
    },
    {
      key: "administration",
      items: [
        {
          key: "users",
          href: "/app/settings/users",
          icon: LuUsers,
          permission: "users.user.read",
        },
        {
          key: "roles",
          href: "/app/settings/roles",
          icon: LuShieldCheck,
          permission: "rbac.role.read",
        },
        {
          key: "approvalSettings",
          href: "/app/settings/approvals",
          icon: LuListChecks,
          permission: "approvals.workflow.manage",
        },
        {
          key: "audit",
          href: "/app/settings/audit",
          icon: LuScrollText,
          permission: "audit.log.read",
        },
        {
          key: "company",
          href: "/app/settings/company",
          icon: LuBuilding2,
          permission: "tenants.tenant.read",
        },
      ],
    },
    {
      key: "personal",
      items: [
        {
          key: "notifications",
          href: "/app/settings/notifications",
          icon: LuBell,
          count: "unread",
        },
        { key: "account", href: "/app/settings/account", icon: LuCircleUser },
      ],
    },
  ],
  platform: [
    {
      key: "overview",
      items: [{ key: "dashboard", href: "/platform", icon: LuLayoutDashboard }],
    },
    {
      key: "administration",
      items: [
        {
          key: "tenants",
          href: "/platform/tenants",
          icon: LuBuilding2,
          permission: "platform.tenant.read",
        },
        {
          key: "plans",
          href: "/platform/plans",
          icon: LuLayers,
          permission: "platform.tenant.read",
        },
        {
          key: "staff",
          href: "/platform/staff",
          icon: LuUserCog,
          permission: "platform.staff.manage",
        },
        {
          key: "audit",
          href: "/platform/audit",
          icon: LuScrollText,
          permission: "platform.audit.read",
        },
      ],
    },
    {
      key: "personal",
      items: [
        {
          key: "notifications",
          href: "/platform/notifications",
          icon: LuBell,
          count: "unread",
          // Every platform role has it, and the API asks for it.
          permission: "platform.tenant.read",
        },
        { key: "account", href: "/platform/account", icon: LuCircleUser },
      ],
    },
  ],
};

export function canOpen(item: NavItem, access: Access): boolean {
  return (
    (!item.permission || access.permissions.includes(item.permission)) &&
    (!item.module || access.modules.includes(item.module))
  );
}

export function filterNav(
  sections: NavSection[],
  access: Access
): NavSection[] {
  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => canOpen(item, access)),
    }))
    .filter((section) => section.items.length > 0);
}

export const isUnder = (path: string, parent: string) =>
  path === parent || path.startsWith(`${parent}/`);

/** The entry that covers a path: the longest one that matches whole segments. */
export function findNavItem(path: string): NavItem | undefined {
  return [...nav.tenant, ...nav.platform]
    .flatMap((section) => section.items)
    .filter((item) => isUnder(path, item.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
}
