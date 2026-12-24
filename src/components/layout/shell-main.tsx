import type { ReactNode } from "react";

import { SidebarInset } from "@/components/ui/sidebar";

interface ShellMainProps {
  topbar: ReactNode;
  children: ReactNode;
}

/** Everything next to the sidebar. */
export function ShellMain({ topbar, children }: ShellMainProps) {
  return (
    <SidebarInset className="min-w-0">
      {topbar}
      <div className="mx-auto w-full max-w-360 flex-1 space-y-5 p-4 sm:p-6 xl:px-8 xl:py-6.5">
        {children}
      </div>
    </SidebarInset>
  );
}
