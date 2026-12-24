import { useTranslations } from "next-intl";
import { LuCheck } from "react-icons/lu";

import { cn } from "@/lib/utils";

export interface Step {
  label: string;
  detail?: string;
}

interface ProgressStepsProps {
  /** Names the process for screen readers. */
  label: string;
  steps: Step[];
  /** The position of the current step, from 0. All are done when it is past the last. */
  current: number;
  className?: string;
}

export function ProgressSteps({
  label,
  steps,
  current,
  className,
}: ProgressStepsProps) {
  const t = useTranslations("steps");
  return (
    <ol
      aria-label={label}
      className={cn(
        "flex flex-col gap-4 md:flex-row md:items-center md:gap-3",
        className
      )}
    >
      {steps.map((step, index) => {
        const isDone = index < current;
        const isCurrent = index === current;
        const isLast = index === steps.length - 1;
        return (
          <li
            key={step.label}
            aria-current={isCurrent ? "step" : undefined}
            className={cn("flex items-center gap-3", !isLast && "md:flex-1")}
          >
            <span
              className={cn(
                "flex size-6.5 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums",
                isDone && "bg-brand text-brand-foreground",
                isCurrent &&
                  "border-2 border-brand bg-card text-brand-soft-foreground ring-4 ring-brand-soft",
                !isDone && !isCurrent && "bg-muted text-muted-foreground"
              )}
              aria-hidden
            >
              {isDone ? (
                <LuCheck className="size-3.5" strokeWidth={3} />
              ) : (
                index + 1
              )}
            </span>
            <span className="leading-snug md:whitespace-nowrap">
              <span
                className={cn(
                  "block text-[13px] font-semibold",
                  !isDone && !isCurrent && "text-muted-foreground"
                )}
              >
                {step.label}
                {isDone ? (
                  <span className="sr-only"> ({t("done")})</span>
                ) : null}
              </span>
              {step.detail ? (
                <span className="block text-xs text-muted-foreground">
                  {step.detail}
                </span>
              ) : null}
            </span>
            {isLast ? null : (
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
