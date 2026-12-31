import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { LuCheck, LuMinus, LuX } from "react-icons/lu";

import { cn } from "@/lib/utils";

export interface Step {
  label: string;
  detail?: string;
  /** How it ended, when it is neither done nor still to come. */
  state?: "failed" | "skipped";
  /** More about the step, under it. Only when the steps are below each other. */
  content?: ReactNode;
}

interface ProgressStepsProps {
  /** Names the process for screen readers. */
  label: string;
  steps: Step[];
  /** The position of the current step, from 0. All are done when it is past the last. */
  current: number;
  /** "vertical" at every width, for a narrow place or steps with content. */
  orientation?: "horizontal" | "vertical";
  className?: string;
}

export function ProgressSteps({
  label,
  steps,
  current,
  orientation = "horizontal",
  className,
}: ProgressStepsProps) {
  const t = useTranslations("steps");
  const isRow = orientation === "horizontal";
  return (
    <ol
      aria-label={label}
      className={cn(
        "flex flex-col gap-4",
        isRow && "md:flex-row md:items-center md:gap-3",
        className
      )}
    >
      {steps.map((step, index) => {
        const isDone = !step.state && index < current;
        const isCurrent = !step.state && index === current;
        const note = isDone ? "done" : step.state;
        const isLast = index === steps.length - 1;
        return (
          <li
            key={step.label}
            aria-current={isCurrent ? "step" : undefined}
            className={cn(
              "flex gap-3",
              step.content ? "items-start" : "items-center",
              isRow && !isLast && "md:flex-1"
            )}
          >
            <span
              className={cn(
                "flex size-6.5 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums",
                isDone && "bg-brand text-brand-foreground",
                isCurrent &&
                  "border-2 border-brand bg-card text-brand-soft-foreground ring-4 ring-brand-soft",
                step.state === "failed" &&
                  "bg-destructive-soft text-destructive",
                !isDone &&
                  !isCurrent &&
                  step.state !== "failed" &&
                  "bg-muted text-muted-foreground"
              )}
              aria-hidden
            >
              {isDone ? (
                <LuCheck className="size-3.5" strokeWidth={3} />
              ) : step.state === "failed" ? (
                <LuX className="size-3.5" strokeWidth={3} />
              ) : step.state === "skipped" ? (
                <LuMinus className="size-3.5" strokeWidth={3} />
              ) : (
                index + 1
              )}
            </span>
            <div
              className={cn(
                "min-w-0 leading-snug",
                isRow ? "md:whitespace-nowrap" : "flex-1"
              )}
            >
              <span
                className={cn(
                  "block text-[13px] font-semibold",
                  !isDone &&
                    !isCurrent &&
                    step.state !== "failed" &&
                    "text-muted-foreground"
                )}
              >
                {step.label}
                {note ? <span className="sr-only"> ({t(note)})</span> : null}
              </span>
              {step.detail ? (
                <span className="block text-xs text-muted-foreground">
                  {step.detail}
                </span>
              ) : null}
              {step.content}
            </div>
            {isLast || !isRow ? null : (
              <span
                className={cn(
                  "hidden h-0.5 min-w-6 flex-1 rounded-full md:block",
                  isDone ? "bg-brand" : "bg-border"
                )}
                aria-hidden
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
