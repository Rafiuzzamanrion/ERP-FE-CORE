"use client";

import type { ComponentProps } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/** In this order, and at most five: more than that cannot be told apart. */
const COLOURS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

type Datum = Record<string, string | number>;

interface ChartCardProps {
  title: string;
  description?: string;
  type?: "bar" | "line";
  data: Datum[];
  /** The key of the horizontal axis. */
  category: { key: string; label: string };
  series: { key: string; label: string }[];
  formatValue?: (value: number) => string;
  className?: string;
}

/** One axis, theme colours, a tooltip, and the same numbers as a table for screen readers. */
export function ChartCard({
  title,
  description,
  type = "bar",
  data,
  category,
  series,
  formatValue = String,
  className,
}: ChartCardProps) {
  const shown = series.slice(0, COLOURS.length);
  const config: ChartConfig = Object.fromEntries(
    shown.map((item, index) => [
      item.key,
      { label: item.label, color: COLOURS[index] },
    ])
  );
  const Chart = type === "bar" ? BarChart : LineChart;
  const text = (value: string | number | undefined) =>
    typeof value === "number" ? formatValue(value) : (value ?? "");
  const tooltip: ComponentProps<typeof ChartTooltipContent>["formatter"] = (
    value,
    name
  ) => (
    <div className="flex flex-1 justify-between gap-4">
      <span className="text-muted-foreground">
        {config[String(name)]?.label}
      </span>
      <span className="font-medium tabular-nums">{text(Number(value))}</span>
    </div>
  );

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={config}
          className="aspect-auto h-64 w-full"
          aria-hidden
        >
          <Chart data={data} accessibilityLayer={false} barGap={2}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey={category.key} tickLine={false} axisLine={false} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width="auto"
              tickFormatter={(value: number) => formatValue(value)}
            />
            <ChartTooltip
              content={<ChartTooltipContent formatter={tooltip} />}
            />
            {shown.length > 1 ? (
              <ChartLegend content={<ChartLegendContent />} />
            ) : null}
            {shown.map((item) =>
              type === "bar" ? (
                <Bar
                  key={item.key}
                  dataKey={item.key}
                  fill={`var(--color-${item.key})`}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              ) : (
                <Line
                  key={item.key}
                  dataKey={item.key}
                  type="monotone"
                  stroke={`var(--color-${item.key})`}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              )
            )}
          </Chart>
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
      </CardContent>
    </Card>
  );
}
