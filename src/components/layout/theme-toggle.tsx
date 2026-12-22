"use client";

import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { LuMoon, LuSun } from "react-icons/lu";

import { IconButton } from "@/components/shared/icon-button";

const subscribe = () => () => {};

export function ThemeToggle() {
  const t = useTranslations("theme");
  const { resolvedTheme, setTheme } = useTheme();
  // The server cannot know the theme, so the first render must not depend on it.
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
  const isDark = isClient && resolvedTheme === "dark";
  return (
    <IconButton
      label={isDark ? t("toLight") : t("toDark")}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      {isDark ? <LuSun /> : <LuMoon />}
    </IconButton>
  );
}
