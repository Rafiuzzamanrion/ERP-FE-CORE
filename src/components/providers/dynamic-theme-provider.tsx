"use client";

import { useTheme } from "next-themes";
import { useEffect, type ReactNode } from "react";

import { brandLightness } from "@/lib/brand";
import { useAppSelector } from "@/redux/hooks";

/**
 * Gives a company its own brand colour. It may only change the two brand tokens, and it
 * picks the lightness itself, so that every hue stays readable.
 */
export function DynamicThemeProvider({ children }: { children: ReactNode }) {
  const hue = useAppSelector((state) => state.ui.accentHue);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (hue === null) return;
    const { style } = document.documentElement;
    const theme = resolvedTheme === "dark" ? "dark" : "light";
    style.setProperty("--brand-hue", String(hue));
    style.setProperty("--brand-lightness", `${brandLightness(hue, theme)}%`);
    return () => {
      style.removeProperty("--brand-hue");
      style.removeProperty("--brand-lightness");
    };
  }, [hue, resolvedTheme]);

  return children;
}
