"use client";

import { useState, type ReactNode } from "react";

import { SidebarProvider } from "@/components/ui/sidebar";
import { useMediaQuery } from "@/hooks/use-media-query";

/** Only wide screens remember the choice: below 1280 px the rail is the normal state. */
const SIDEBAR_COOKIE = "sidebar_wide";
const YEAR = 60 * 60 * 24 * 365;

interface ShellProviderProps {
  /** What the person chose on a wide screen. */
  defaultOpen?: boolean;
  children: ReactNode;
}

export function ShellProvider({
  defaultOpen = true,
  children,
}: ShellProviderProps) {
  const isWide = useMediaQuery("(min-width: 1280px)", true);
  const [isOpenWide, setIsOpenWide] = useState(defaultOpen);
  const [isOpenNarrow, setIsOpenNarrow] = useState(false);
  const change = (isOpen: boolean) => {
    if (!isWide) {
      setIsOpenNarrow(isOpen);
      return;
    }
    setIsOpenWide(isOpen);
    document.cookie = `${SIDEBAR_COOKIE}=${isOpen}; path=/; max-age=${YEAR}; samesite=lax`;
  };
  return (
    <SidebarProvider
      open={isWide ? isOpenWide : isOpenNarrow}
      onOpenChange={change}
    >
      {children}
    </SidebarProvider>
  );
}
