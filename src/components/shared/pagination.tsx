"use client";

import { useTranslations } from "next-intl";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import {
  Pagination as PaginationRoot,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PageMeta } from "@/types/api";
import { cn } from "@/lib/utils";

/** The first, the last and the current page with its neighbours. Null is a gap. */
export function pageList(page: number, totalPages: number): (number | null)[] {
  const wanted = new Set(
    [1, page - 1, page, page + 1, totalPages].filter(
      (item) => item >= 1 && item <= totalPages
    )
  );
  const pages = [...wanted].sort((a, b) => a - b);
  return pages.flatMap((item, index) => {
    const gap = item - (pages[index - 1] ?? item);
    // A gap of one page is that page: it takes no more room than the dots.
    if (gap === 2) return [item - 1, item];
    return gap > 2 ? [null, item] : [item];
  });
}

const SIZES = [10, 20, 50, 100];

interface PaginationProps {
  meta: PageMeta;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  className?: string;
}

export function Pagination({
  meta,
  onPageChange,
  onLimitChange,
  className,
}: PaginationProps) {
  const t = useTranslations("table");
  const { page, limit, total, total_pages: totalPages } = meta;
  const sizes = [...new Set([...SIZES, limit])].sort((a, b) => a - b);

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 text-sm",
        className
      )}
    >
      <div className="flex items-center gap-4 text-muted-foreground">
        <span aria-live="polite">
          {total === 0
            ? t("noEntries")
            : t("range", {
                from: (page - 1) * limit + 1,
                to: Math.min(page * limit, total),
                total,
              })}
        </span>
        {onLimitChange ? (
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline">{t("rowsPerPage")}</span>
            <Select
              value={String(limit)}
              onValueChange={(value) => onLimitChange(Number(value))}
            >
              <SelectTrigger size="sm" aria-label={t("rowsPerPage")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {sizes.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>
      {totalPages > 1 ? (
        <PaginationRoot className="mx-0 w-auto">
          <PaginationContent>
            <PaginationItem>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("previous")}
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
              >
                <LuChevronLeft />
              </Button>
            </PaginationItem>
            {pageList(page, totalPages).map((item, index) => (
              <PaginationItem key={item ?? `gap-${index}`}>
                {item === null ? (
                  <PaginationEllipsis />
                ) : (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    // `secondary` is almost the page colour in light.
                    className={cn(
                      item === page &&
                        "bg-brand-soft font-semibold text-brand-soft-foreground hover:bg-brand-soft hover:text-brand-soft-foreground"
                    )}
                    aria-label={t("goToPage", { page: item })}
                    aria-current={item === page ? "page" : undefined}
                    onClick={() => onPageChange(item)}
                  >
                    {item}
                  </Button>
                )}
              </PaginationItem>
            ))}
            <PaginationItem>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("next")}
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                <LuChevronRight />
              </Button>
            </PaginationItem>
          </PaginationContent>
        </PaginationRoot>
      ) : null}
    </div>
  );
}
