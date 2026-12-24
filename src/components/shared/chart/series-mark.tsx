import { cn } from "@/lib/utils";

import { SERIES } from "./series";

interface SeriesMarkProps {
  /** The place of the series, from 0. */
  series: number;
  className?: string;
}

/** The colour of a chart series, next to its name. Never without that name. */
export function SeriesMark({ series, className }: SeriesMarkProps) {
  return (
    <span
      className={cn(
        "inline-block size-2.5 shrink-0 rounded-[3px]",
        SERIES[series]?.className,
        className
      )}
      aria-hidden
    />
  );
}
