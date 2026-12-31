"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";

import { SessionSync } from "@/features/auth/components/session-sync";
import { NotificationsBell } from "@/features/notifications/components/notifications-bell";

import { CommandSearch } from "./command-search";
import { ThemeToggle, THEMES } from "./theme-toggle";
import { TopbarFrame, type Crumb } from "./topbar-frame";
import { useShellNav, type Area } from "./use-shell-nav";

export function Topbar({ area }: { area: Area }) {
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const { setTheme } = useTheme();
  const { sections, hasNotifications } = useShellNav(area);

  const section = sections.find(({ items }) => items.some((i) => i.isActive));
  const page = section?.items.find(({ isActive }) => isActive);
  const crumbs: Crumb[] =
    section && page
      ? [
          { label: section.label },
          // On a page below it, this is the way back.
          {
            label: page.label,
            href: page.href === pathname ? undefined : page.href,
          },
        ].filter(({ label }, index, all) => label !== all[index + 1]?.label)
      : [];

  return (
    <TopbarFrame crumbs={crumbs}>
      <SessionSync />
      <CommandSearch
        sections={[
          ...sections.map(({ key, label, items }) => ({
            key,
            label,
            items: items.map((item) => ({
              key: item.key,
              label: item.label,
              icon: item.icon,
              count: item.count,
              onSelect: () => router.push(item.href),
            })),
          })),
          {
            key: "theme",
            label: t("shell.themeGroup"),
            items: THEMES.map(({ value, icon }) => ({
              key: value,
              label: t("theme.use", {
                theme: t(`theme.${value}`).toLowerCase(),
              }),
              icon,
              onSelect: () => setTheme(value),
            })),
          },
        ]}
      />
      <ThemeToggle />
      {hasNotifications ? <NotificationsBell area={area} /> : null}
    </TopbarFrame>
  );
}
