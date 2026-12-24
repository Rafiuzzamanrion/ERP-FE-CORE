import type { ChartConfig } from "@/components/ui/chart";

/** In this order, and at most five: more than that cannot be told apart. */
export const SERIES = [
  { color: "var(--chart-1)", className: "bg-chart-1" },
  { color: "var(--chart-2)", className: "bg-chart-2" },
  { color: "var(--chart-3)", className: "bg-chart-3" },
  { color: "var(--chart-4)", className: "bg-chart-4" },
  { color: "var(--chart-5)", className: "bg-chart-5" },
] as const;

export function configOf(items: { key: string; label: string }[]): ChartConfig {
  return Object.fromEntries(
    items.map(({ key, label }, index) => [
      key,
      { label, color: SERIES[index]?.color },
    ])
  );
}
