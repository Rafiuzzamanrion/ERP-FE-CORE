import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

interface MoneyProps {
  /** Whole poisha, as the API sends it. */
  amount: number;
  currency?: string;
  className?: string;
}

export function Money({ amount, currency, className }: MoneyProps) {
  return (
    <span className={cn("whitespace-nowrap tabular-nums", className)}>
      {formatMoney(amount, currency)}
    </span>
  );
}
