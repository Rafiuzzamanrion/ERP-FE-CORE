import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { AppSidebar } from "./app-sidebar";
import { ShellMain } from "./shell-main";
import { ShellProvider } from "./shell-provider";
import { Topbar } from "./topbar";
import type { Area } from "./use-shell-nav";

interface AppShellProps {
  area: Area;
  children: ReactNode;
}

export async function AppShell({ area, children }: AppShellProps) {
  // Written by ShellProvider. A server file cannot read a constant of a client file.
  const isOpen = (await cookies()).get("sidebar_wide")?.value !== "false";
  return (
    <ShellProvider defaultOpen={isOpen}>
      <AppSidebar area={area} />
      <ShellMain topbar={<Topbar area={area} />}>{children}</ShellMain>
    </ShellProvider>
  );
}
