"use client";

import type { ReactNode } from "react";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

import {
  CartesianChart,
  type CartesianChartProps,
} from "./chart/cartesian-chart";
import { DonutChart, type DonutChartProps } from "./chart/donut-chart";

type ChartCardProps = (CartesianChartProps | DonutChartProps) & {
  title: string;
  description?: string;
  /** Top right: a SegmentedControl for the period, or a short text. */
  action?: ReactNode;
  /** The figure above the chart, and what it means. */
  headline?: { value: ReactNode; label: string };
  className?: string;
};

/** A chart with its title. The types are bar, line, area and donut. */
export function ChartCard({
  title,
  description,
  action,
  headline,
  className,
  ...chart
}: ChartCardProps) {
  return (
    <Card className={className}>
      <CardHeader className="items-center">
        <h2 className="text-sm font-semibold">{title}</h2>
        {description ? (
          <CardDescription className="text-[13px]">
            {description}
          </CardDescription>
        ) : null}
        {action ? (
          <CardAction className="self-center text-xs text-muted-foreground">
            {action}
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        {headline ? (
          <p className="flex flex-wrap items-baseline gap-x-2.5">
            <span className="text-[22px] leading-none font-medium tabular-nums">
              {headline.value}
            </span>
            <span className="text-[13px] text-muted-foreground">
              {headline.label}
            </span>
          </p>
        ) : null}
        {chart.type === "donut" ? (
          <DonutChart {...chart} />
        ) : (
          <CartesianChart title={title} {...chart} />
        )}
      </CardContent>
    </Card>
  );
}
