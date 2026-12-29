"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { Toaster } from "react-hot-toast";

import { TooltipProvider } from "@/components/ui/tooltip";

const toastOptions = {
  // The library shows a success for only two seconds.
  duration: 4000,
  className:
    "border! bg-popover! text-popover-foreground! rounded-lg! shadow-popover! text-sm!",
  success: {
    duration: 4000,
    iconTheme: {
      primary: "var(--success)",
      secondary: "var(--success-foreground)",
    },
  },
  error: {
    iconTheme: {
      primary: "var(--destructive)",
      secondary: "var(--destructive-foreground)",
    },
  },
};

export function RootProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster position="top-center" toastOptions={toastOptions} />
    </ThemeProvider>
  );
}
