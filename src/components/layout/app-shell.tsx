import { cookies } from "next/headers";
import type { ReactNode } from "react";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import { AppSidebar, type Area } from "./app-sidebar";
import { Topbar } from "./topbar";

interface AppShellProps {
  area: Area;
  children: ReactNode;
}

export async function AppShell({ area, children }: AppShellProps) {
  // The sidebar writes this cookie when somebody opens or closes it.
  const isOpen = (await cookies()).get("sidebar_state")?.value !== "false";
  return (
    <SidebarProvider defaultOpen={isOpen}>
      <AppSidebar area={area} />
      <SidebarInset className="min-w-0">
        <Topbar area={area} />
        <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-4 sm:p-6">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
