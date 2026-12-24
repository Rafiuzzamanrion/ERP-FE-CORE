import { StatusBadge } from "./status-badge";

export interface Delta {
  /** With its sign, such as "+3.2%". */
  label: string;
  direction: "up" | "down" | "flat";
  /** The direction that is good news. */
  good?: "up" | "down";
}

interface DeltaChipProps extends Delta {
  className?: string;
}

/** A change since last time. Good news is green, and the rest asks for a look. */
export function DeltaChip({
  label,
  direction,
  good = "up",
  className,
}: DeltaChipProps) {
  const tone =
    direction === "flat"
      ? "neutral"
      : direction === good
        ? "success"
        : "warning";
  return (
    <StatusBadge tone={tone} className={className}>
      {label}
    </StatusBadge>
  );
}
