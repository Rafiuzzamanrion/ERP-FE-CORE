import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";

import { useSession } from "@/components/providers/session-provider";
import { filterNav, findNavItem, nav } from "@/config/nav";
import { useCountTasksQuery } from "@/features/approvals/approvals.api";
import { useGetUnreadCountQuery } from "@/features/notifications/notifications.api";

import type { SidebarSection } from "./sidebar-frame";

export type Area = keyof typeof nav;

/** The menu that this person has here, in words. */
export function useShellNav(area: Area) {
  const t = useTranslations("nav");
  const current = findNavItem(usePathname());
  const session = useSession();
  const tenant = session.tenants.find(({ id }) => id === session.tenantId);
  // In a company, notifications belong to that company.
  const hasNotifications =
    area === "platform" || Boolean(tenant && !tenant.suspended);
  const { data: unread } = useGetUnreadCountQuery(area, {
    skip: !hasNotifications,
  });
  const { data: approvals } = useCountTasksQuery(undefined, {
    skip:
      area === "platform" ||
      !hasNotifications ||
      !("approvals.task.decide" in session.permissions),
  });
  const counts = { unread, approvals };
  const sections = filterNav(nav[area], {
    permissions:
      area === "platform"
        ? session.platformPermissions
        : Object.keys(session.permissions),
    modules: session.modules,
  }).map((section): SidebarSection => ({
    key: section.key,
    label: t(`sections.${section.key}`),
    items: section.items.map((item) => ({
      key: item.key,
      label: t(`items.${item.key}`),
      href: item.href,
      icon: item.icon,
      count: item.count && counts[item.count],
      isActive: item.href === current?.href,
    })),
  }));
  return { sections, hasNotifications };
}
