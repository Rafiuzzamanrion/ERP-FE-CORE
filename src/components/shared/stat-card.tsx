import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { DeltaChip, type Delta } from "./delta-chip";
import { Sparkline } from "./sparkline";

interface StatCardProps {
  label: string;
  /** The figure. */
  value: ReactNode;
  delta?: Delta;
  history?: number[];
  /** What the change is measured against, such as "vs November 2026". */
  footnote?: string;
  className?: string;
}

export function StatCard({
  label,
  value,
  delta,
  history,
  footnote,
  className,
}: StatCardProps) {
  return (
    <Card className={cn("@container h-full", className)}>
      <CardContent className="flex h-full flex-col gap-2.5">
        <div className="flex min-h-6 items-center justify-between gap-3">
          <p className="text-[13px] text-muted-foreground">{label}</p>
          {delta ? <DeltaChip {...delta} /> : null}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
          <p className="text-[28px] leading-none font-semibold tracking-tight tabular-nums">
            {value}
          </p>
          {history ? (
            <Sparkline
              data={history}
              label={label}
              // Not `hidden`: a chart without a size complains.
              className="w-24 max-w-full @max-[15rem]:sr-only"
            />
          ) : null}
        </div>
        {footnote ? (
          <p className="text-xs text-muted-foreground">{footnote}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
