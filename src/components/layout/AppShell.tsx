"use client";

import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { pageTransition } from "@/lib/motion";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import type { ShellUser } from "@/types";

interface AppShellProps {
  children: React.ReactNode;
  user?: ShellUser | null;
  onLogout?: () => void;
}

export default function AppShell({ children, user, onLogout }: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <Sidebar userRole={user?.role} />
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <Topbar user={user} onLogout={onLogout} />
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-6 min-w-0">
          <AnimatePresence mode="sync">
            <motion.div
              key={pathname}
              variants={pageTransition}
              initial="hidden"
              animate="visible"
              exit="exit"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
