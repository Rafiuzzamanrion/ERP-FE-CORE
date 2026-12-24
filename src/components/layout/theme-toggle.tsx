"use client";

import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { LuMonitor, LuMoon, LuSun } from "react-icons/lu";

import { SegmentedControl } from "@/components/shared/segmented-control";
import { useIsClient } from "@/hooks/use-is-client";

export const THEMES = [
  { value: "light", icon: LuSun },
  { value: "dark", icon: LuMoon },
  { value: "system", icon: LuMonitor },
] as const;

type Theme = (typeof THEMES)[number]["value"];

export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations("theme");
  const { theme, setTheme } = useTheme();
  // The server cannot know the choice, so nothing is chosen in the first render.
  const isClient = useIsClient();
  const chosen = THEMES.find(({ value }) => value === theme)?.value;
  return (
    <SegmentedControl<Theme>
      label={t("label")}
      value={isClient ? (chosen ?? "system") : null}
      onChange={setTheme}
      options={THEMES.map(({ value, icon }) => ({
        value,
        icon,
        label: t(value),
      }))}
      className={className}
    />
  );
}
