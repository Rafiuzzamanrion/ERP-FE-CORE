import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface DetailsListProps {
  items: { label: string; value: ReactNode }[];
  className?: string;
}

/** Names and values of one record. An empty value shows as a dash. */
export function DetailsList({ items, className }: DetailsListProps) {
  return (
    <dl
      className={cn(
        "grid gap-x-6 *:border-t *:py-3 sm:grid-cols-2 [&>*:first-child]:border-t-0 sm:[&>*:nth-child(2)]:border-t-0",
        className
      )}
    >
      {items.map(({ label, value }) => (
        <div key={label} className="min-w-0 space-y-1">
          <dt className="text-[13px] text-muted-foreground">{label}</dt>
          <dd className="text-sm wrap-anywhere">{value || "–"}</dd>
        </div>
      ))}
    </dl>
  );
}
