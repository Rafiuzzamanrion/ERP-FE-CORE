import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The box around a table. */
export function TableFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-card shadow-card",
        className
      )}
    >
      {children}
    </div>
  );
}

/** Holds a table that may be wider than its box. The arrow keys scroll it too. */
export function TableScroll({
  label,
  children,
}: {
  /** The name of the table. */
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="overflow-x-auto focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring focus-visible:ring-inset **:data-[slot=table-container]:overflow-visible"
    >
      {children}
    </div>
  );
}
