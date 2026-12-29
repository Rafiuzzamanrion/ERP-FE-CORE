"use client";

import { useId, type ComponentProps } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { configOf, SERIES } from "./series";

export interface CartesianChartProps {
  type?: "bar" | "line" | "area";
  data: Record<string, string | number>[];
  /** The key of the horizontal axis. */
  category: { key: string; label: string };
  series: { key: string; label: string }[];
  formatValue?: (value: number) => string;
}

/** One axis, theme colours, a tooltip, and the same numbers as a table for screen readers. */
export function CartesianChart({
  title,
  type = "bar",
  data,
  category,
  series,
  formatValue = String,
}: CartesianChartProps & { title: string }) {
  const id = useId();
  const shown = series.slice(0, SERIES.length);
  const config = configOf(shown);
  const isArea = type === "area";
  const text = (value: string | number | undefined) =>
    typeof value === "number" ? formatValue(value) : (value ?? "");
  const tooltip: ComponentProps<typeof ChartTooltipContent>["formatter"] = (
    value,
    name
  ) => (
    <div className="flex flex-1 justify-between gap-4">
      {shown.length > 1 ? <span>{config[String(name)]?.label}</span> : null}
      <span className="font-semibold tabular-nums">{text(Number(value))}</span>
    </div>
  );

  return (
    <>
      <ChartContainer
        config={config}
        // A height of its own: with only a minimum, the chart is empty in a card that nothing stretches.
        className="aspect-auto h-52 w-full shrink-0 grow"
        aria-hidden
      >
        <ComposedChart
          data={data}
          accessibilityLayer={false}
          barGap={2}
          margin={{
            top: 8,
            right: isArea ? 16 : 8,
            bottom: 0,
            left: isArea ? 16 : 0,
          }}
        >
          <defs>
            {shown.map(({ key }) => (
              <linearGradient
                key={key}
                id={id + key}
                x1="0"
                x2="0"
                y1="0"
                y2="1"
              >
                <stop
                  offset="0"
                  stopColor={`var(--color-${key})`}
                  stopOpacity={0.26}
                />
                <stop
                  offset="1"
                  stopColor={`var(--color-${key})`}
                  stopOpacity={0}
                />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 4" />
          <XAxis
            dataKey={category.key}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            scale={type === "bar" ? "band" : "point"}
          />
          <YAxis
            hide={isArea}
            domain={isArea ? ["auto", "auto"] : undefined}
            tickLine={false}
            axisLine={false}
            width="auto"
            tickFormatter={(value: number) => formatValue(value)}
          />
          <ChartTooltip
            // The newest value is shown until somebody points at another one.
            defaultIndex={isArea ? data.length - 1 : undefined}
            cursor={
              type === "bar"
                ? undefined
                : { stroke: "var(--chart-1)", strokeDasharray: "2 3" }
            }
            content={
              <ChartTooltipContent
                formatter={tooltip}
                className="min-w-0 border-transparent bg-foreground text-background"
              />
            }
          />
          {shown.length > 1 ? (
            <ChartLegend content={<ChartLegendContent />} />
          ) : null}
          {shown.map(({ key }) => {
            const color = `var(--color-${key})`;
            if (type === "bar") {
              return (
                <Bar
                  key={key}
                  dataKey={key}
                  fill={color}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              );
            }
            if (type === "line") {
              return (
                <Line
                  key={key}
                  dataKey={key}
                  type="monotone"
                  stroke={color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              );
            }
            return (
              <Area
                key={key}
                dataKey={key}
                type="linear"
                stroke={color}
                strokeWidth={2}
                fill={`url(#${id + key})`}
                fillOpacity={1}
                dot={false}
                activeDot={{ r: 4 }}
              />
            );
          })}
        </ComposedChart>
      </ChartContainer>
      <div className="sr-only **:data-[slot=table-container]:overflow-visible">
        <Table aria-label={title}>
          <TableHeader>
            <TableRow>
              <TableHead>{category.label}</TableHead>
              {shown.map((item) => (
                <TableHead key={item.key}>{item.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
              <TableRow key={String(row[category.key])}>
                <TableCell>{row[category.key]}</TableCell>
                {shown.map((item) => (
                  <TableCell key={item.key}>{text(row[item.key])}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
