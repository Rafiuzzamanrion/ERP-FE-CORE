import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { LuTrendingDown, LuTrendingUp } from "react-icons/lu";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { Sparkline } from "./sparkline";

interface StatCardProps {
  title: string;
  value: ReactNode;
  icon?: IconType;
  trend?: { label: string; direction: "up" | "down"; isGood: boolean };
  history?: number[];
  className?: string;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  history,
  className,
}: StatCardProps) {
  const TrendIcon = trend?.direction === "down" ? LuTrendingDown : LuTrendingUp;
  return (
    <Card className={cn("py-5", className)}>
      <CardContent className="space-y-3 px-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {Icon ? (
            <Icon className="size-5 shrink-0 text-primary" aria-hidden />
          ) : null}
        </div>
        <p className="text-3xl font-semibold tracking-tight">{value}</p>
        {trend ? (
          <p
            className={cn(
              "flex items-center gap-1.5 text-sm",
              trend.isGood ? "text-success" : "text-destructive"
            )}
          >
            <TrendIcon className="size-4" aria-hidden />
            {trend.label}
          </p>
        ) : null}
        {history ? <Sparkline data={history} label={title} /> : null}
      </CardContent>
    </Card>
  );
}
