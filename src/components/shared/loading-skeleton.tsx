"use client";

import { useTranslations } from "next-intl";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface LoadingSkeletonProps {
  variant?: "page" | "cards" | "list" | "form";
  /** How many cards, rows or fields. */
  count?: number;
  /**
   * What a list or a form lies on. The `page` and `cards` variants know it themselves.
   * On the page background a skeleton is darker, or nobody would see it.
   */
  surface?: "card" | "page";
  className?: string;
}

/** Has the shape of what is loading, so the page does not jump. */
export function LoadingSkeleton({
  variant = "list",
  count = 4,
  surface = "card",
  className,
}: LoadingSkeletonProps) {
  const t = useTranslations("common");
  const onSurface = surface === "page" && "bg-skeleton";
  const items = Array.from({ length: count }, (_, index) => index);
  return (
    <div role="status" className={className}>
      <span className="sr-only">{t("loading")}</span>
      {variant === "page" ? (
        <div className="space-y-8">
          <div className="space-y-2">
            <Skeleton className="h-8 w-56 bg-skeleton" />
            <Skeleton className="h-5 w-80 max-w-full bg-skeleton" />
          </div>
          <Card>
            <CardContent className="space-y-4">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-52 w-full" />
            </CardContent>
          </Card>
        </div>
      ) : null}
      {variant === "cards" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {items.map((item) => (
            <Card key={item} className="h-36">
              <CardContent className="space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
      {variant === "list" || variant === "form" ? (
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item} className="space-y-2">
              <Skeleton className={cn("h-4 w-32", onSurface)} />
              <Skeleton
                className={cn(
                  "w-full",
                  variant === "form" ? "h-9" : "h-4",
                  onSurface
                )}
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
