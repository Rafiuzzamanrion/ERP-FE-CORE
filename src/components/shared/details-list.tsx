import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface DetailsListProps {
  items: { label: string; value: ReactNode }[];
  className?: string;
}

/** Names and values of one record. An empty value shows as a dash. */
export function DetailsList({ items, className }: DetailsListProps) {
  return (
    <dl className={cn("grid gap-x-6 gap-y-4 sm:grid-cols-2", className)}>
      {items.map(({ label, value }) => (
        <div key={label} className="min-w-0 space-y-1">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-sm font-medium wrap-anywhere">{value || "–"}</dd>
        </div>
      ))}
    </dl>
  );
}
