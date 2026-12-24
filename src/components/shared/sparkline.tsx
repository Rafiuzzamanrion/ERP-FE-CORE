"use client";

import { Line, LineChart, YAxis } from "recharts";

import { ChartContainer } from "@/components/ui/chart";
import { cn } from "@/lib/utils";

interface SparklineProps {
  data: number[];
  /** What the line shows, for screen readers. */
  label: string;
  className?: string;
}

const config = { value: { color: "var(--brand)" } };

export function Sparkline({ data, label, className }: SparklineProps) {
  if (data.length === 0) return null;
  // One value still makes a line.
  const values = data.length === 1 ? [data[0], data[0]] : data;
  return (
    <ChartContainer
      role="img"
      aria-label={label}
      config={config}
      className={cn("aspect-auto h-8 w-full", className)}
    >
      <LineChart
        accessibilityLayer={false}
        data={values.map((value, index) => ({ index, value }))}
        margin={{ top: 2, right: 0, bottom: 2, left: 0 }}
      >
        <YAxis hide domain={["dataMin", "dataMax"]} />
        <Line
          dataKey="value"
          type="linear"
          stroke="var(--color-value)"
          strokeWidth={1.8}
          dot={false}
          activeDot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  );
}
