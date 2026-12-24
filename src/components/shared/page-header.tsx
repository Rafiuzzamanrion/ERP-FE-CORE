import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Usually a StatusBadge, above the title. */
  status?: ReactNode;
  /** A short line next to the status, such as a number and who made it. */
  meta?: ReactNode;
  /** Outline buttons first, and the one primary button last. */
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  status,
  meta,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="min-w-0 space-y-2">
        {status || meta ? (
          <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-muted-foreground">
            {status}
            {meta ? <span>{meta}</span> : null}
          </div>
        ) : null}
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance wrap-anywhere">
          {title}
        </h1>
        {description ? (
          <p className="text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      ) : null}
    </div>
  );
}
