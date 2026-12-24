import type { ComponentProps } from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const variants = {
  success: "success",
  warning: "warning",
  info: "info",
  destructive: "destructive",
  neutral: "secondary",
} as const;

export type StatusTone = keyof typeof variants;

interface StatusBadgeProps extends Omit<
  ComponentProps<typeof Badge>,
  "variant" | "asChild"
> {
  tone: StatusTone;
}

/** Always a dot and a word, so the colour is never the only sign. */
export function StatusBadge({
  tone,
  children,
  className,
  ...props
}: StatusBadgeProps) {
  return (
    <Badge
      variant={variants[tone]}
      className={cn(
        "gap-1.5 px-2.5 font-semibold tabular-nums",
        tone === "neutral" && "text-muted-foreground",
        className
      )}
      {...props}
    >
      <span
        data-slot="status-dot"
        className="size-1.5 shrink-0 rounded-full bg-current"
        aria-hidden
      />
      {children}
    </Badge>
  );
}
