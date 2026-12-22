import type { Route } from "next";
import type { IconType } from "react-icons";
import {
  LuBuilding2,
  LuLayoutDashboard,
  LuScrollText,
  LuShieldCheck,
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
      items: [{ key: "dashboard", href: "/app", icon: LuLayoutDashboard }],
    },
    {
      key: "administration",
      items: [
        {
          key: "users",
          href: "/app/users",
          icon: LuUsers,
          permission: "users.user.read",
        },
        {
          key: "roles",
          href: "/app/roles",
          icon: LuShieldCheck,
          permission: "rbac.role.read",
        },
        {
          key: "audit",
          href: "/app/audit",
          icon: LuScrollText,
          permission: "audit.log.read",
        },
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
          key: "audit",
          href: "/platform/audit",
          icon: LuScrollText,
          permission: "platform.audit.read",
        },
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
