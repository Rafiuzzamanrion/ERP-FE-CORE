"use client";

import { useTranslations } from "next-intl";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface LoadingSkeletonProps {
  variant?: "page" | "cards" | "list" | "form";
  /** How many cards, rows or fields. */
  count?: number;
  className?: string;
}

/** Has the shape of what is loading, so the page does not jump. */
export function LoadingSkeleton({
  variant = "list",
  count = 4,
  className,
}: LoadingSkeletonProps) {
  const t = useTranslations("common");
  const items = Array.from({ length: count }, (_, index) => index);
  return (
    <div role="status" className={className}>
      <span className="sr-only">{t("loading")}</span>
      {variant === "page" ? (
        <div className="space-y-8">
          <div className="space-y-2">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-5 w-80 max-w-full" />
          </div>
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : null}
      {variant === "cards" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {items.map((item) => (
            <Skeleton key={item} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : null}
      {variant === "list" || variant === "form" ? (
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item} className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton
                className={cn("w-full", variant === "form" ? "h-9" : "h-4")}
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
