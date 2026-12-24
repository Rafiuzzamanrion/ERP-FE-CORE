import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

interface MoneyProps {
  /** Whole poisha, as the API sends it. */
  amount: number;
  currency?: string;
  /** Leaves the paisa out, for a figure that is only looked at. */
  isWhole?: boolean;
  className?: string;
}

export function Money({
  amount,
  currency,
  isWhole = false,
  className,
}: MoneyProps) {
  return (
    <span className={cn("whitespace-nowrap tabular-nums", className)}>
      {formatMoney(amount, currency, isWhole ? 0 : 2)}
    </span>
  );
}
