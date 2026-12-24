"use client";

import { Pie, PieChart } from "recharts";

import { ChartContainer } from "@/components/ui/chart";
import { cn } from "@/lib/utils";

import { configOf, SERIES } from "./series";
import { SeriesMark } from "./series-mark";

export interface DonutChartProps {
  type: "donut";
  /** At most five. Put the small ones together before. */
  data: { key: string; label: string; value: number }[];
  /** The two lines in the middle of the ring. */
  center: { label: string; value: string };
  /** A sentence next to the ring. */
  note?: string;
  formatValue?: (value: number) => string;
}

const percent = new Intl.NumberFormat("en", { style: "percent" });

/** How a whole is split. The legend says the same in words and numbers. */
export function DonutChart({
  data,
  center,
  note,
  formatValue = String,
}: Omit<DonutChartProps, "type">) {
  const parts = data.slice(0, SERIES.length);
  const total = parts.reduce((sum, { value }) => sum + value, 0);
  return (
    <div className="space-y-3.5">
      <div className={cn("flex items-center gap-4", !note && "justify-center")}>
        <div className="relative size-35 shrink-0">
          <ChartContainer
            config={configOf(parts)}
            className="aspect-square size-35"
            aria-hidden
          >
            <PieChart accessibilityLayer={false}>
              <Pie
                data={parts.map(({ key, value }) => ({
                  key,
                  value,
                  fill: `var(--color-${key})`,
                }))}
                dataKey="value"
                nameKey="key"
                innerRadius={46}
                outerRadius={62}
                startAngle={90}
                endAngle={-270}
                stroke="var(--card)"
                strokeWidth={2}
                isAnimationActive={false}
                rootTabIndex={-1}
              />
            </PieChart>
          </ChartContainer>
          <p className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] text-muted-foreground">
              {center.label}
            </span>
            <span className="text-[15px] leading-tight font-semibold tabular-nums">
              {center.value}
            </span>
          </p>
        </div>
        {note ? (
          <p className="text-[13px] text-muted-foreground">{note}</p>
        ) : null}
      </div>
      <ul className="text-[13px]">
        {parts.map(({ key, label, value }, index) => (
          <li key={key} className="flex items-center gap-2.5 border-t py-2">
            <SeriesMark series={index} />
            <span className="min-w-0 flex-1 truncate">{label}</span>
            <span className="text-muted-foreground tabular-nums">
              {formatValue(value)}
            </span>
            <span className="w-9 text-end font-semibold tabular-nums">
              {percent.format(total ? value / total : 0)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
