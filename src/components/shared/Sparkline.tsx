import { useId } from "react";

interface SparklineProps {
  data: number[];
  color?: string;
  fillOpacity?: number;
  strokeWidth?: number;
  height?: number;
}

export function Sparkline({
  data,
  color = "var(--color-chart-1)",
  fillOpacity = 0.15,
  strokeWidth = 2,
  height = 40,
}: SparklineProps) {
  const gradientId = useId();

  if (!data || !data.length) return null;

  const width = 100;
  const padding = 2;

  // If there's only 1 data point, create a 2-point series [val, val] to draw a clean line
  const normalizedData = data.length === 1 ? [data[0], data[0]] : data;

  const min = Math.min(...normalizedData);
  const max = Math.max(...normalizedData);
  const range = max - min;

  const points = normalizedData.map((value, index) => {
    const x =
      padding +
      (index / (normalizedData.length - 1 || 1)) * (width - padding * 2);
    // When range is 0 (all values identical or single value), place line at middle (height / 2)
    const y =
      range === 0
        ? height / 2
        : height - padding - ((value - min) / range) * (height - padding * 2);
    return [x, y];
  });

  const linePath = points
    .map(
      ([x, y], index) =>
        `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`
    )
    .join(" ");

  const areaPath = `${linePath} L ${(width - padding).toFixed(1)} ${height} L ${padding.toFixed(1)} ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-full overflow-visible"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={fillOpacity} />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
