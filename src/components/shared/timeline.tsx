import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { StatusBadge } from "./status-badge";

export interface TimelineItem {
  id: string;
  state: "past" | "current" | "planned";
  title: ReactNode;
  /** The day or the period. */
  when: ReactNode;
  /** Buttons for this item. */
  actions?: ReactNode;
  children?: ReactNode;
}

interface TimelineProps {
  /** Names the list for screen readers. */
  label: string;
  /** In the order to show, usually the newest first. */
  items: TimelineItem[];
  className?: string;
}

const dots = {
  past: "border-border bg-muted",
  current: "border-brand bg-brand",
  planned: "border-dashed border-brand bg-card",
};

/** What was, what is, and what is planned. */
export function Timeline({ label, items, className }: TimelineProps) {
  const t = useTranslations("timeline");
  return (
    <ol aria-label={label} className={className}>
      {items.map(({ id, state, title, when, actions, children }, index) => (
        <li
          key={id}
          aria-current={state === "current" ? "true" : undefined}
          className="relative flex gap-4 pb-6 last:pb-0"
        >
          {index < items.length - 1 ? (
            <span
              className="absolute start-[5.5px] top-4 -bottom-1 w-px bg-border"
              aria-hidden
            />
          ) : null}
          <span
            className={cn(
              "relative mt-1 size-3 shrink-0 rounded-full border-2",
              dots[state]
            )}
            aria-hidden
          />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  {title}
                  {state === "past" ? null : (
                    <StatusBadge
                      tone={state === "current" ? "success" : "info"}
                    >
                      {t(state)}
                    </StatusBadge>
                  )}
                </div>
                <div className="text-xs text-muted-foreground tabular-nums">
                  {when}
                </div>
              </div>
              {actions}
            </div>
            {children}
          </div>
        </li>
      ))}
    </ol>
  );
}
