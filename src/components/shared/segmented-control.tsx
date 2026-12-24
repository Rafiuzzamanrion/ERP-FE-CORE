"use client";

import { cva, type VariantProps } from "class-variance-authority";
import type { IconType } from "react-icons";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  /** Phones show it instead of the label. */
  icon?: IconType;
  /** Says why it cannot be chosen, and switches it off. */
  unavailable?: string;
}

const track = cva("rounded-md border p-[3px]", {
  variants: {
    variant: {
      default: "bg-secondary",
      sidebar: "w-full border-sidebar-border bg-sidebar-accent",
    },
  },
  defaultVariants: { variant: "default" },
});

const segment = cva(
  "h-7 rounded-sm px-2.5 text-xs font-semibold text-muted-foreground hover:bg-transparent hover:text-foreground aria-disabled:cursor-not-allowed aria-disabled:opacity-60 aria-disabled:hover:text-muted-foreground",
  {
    variants: {
      variant: {
        default:
          "data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-card",
        sidebar:
          "flex-1 px-1 text-[11px] data-[state=on]:bg-sidebar-primary data-[state=on]:text-sidebar-primary-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

interface SegmentedControlProps<T extends string> extends VariantProps<
  typeof track
> {
  /** Names the choice for screen readers. */
  label: string;
  options: SegmentedOption<T>[];
  /** Null while nothing is chosen. */
  value: T | null;
  onChange: (value: T) => void;
  className?: string;
}

/** One choice out of a few views. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  variant,
  className,
}: SegmentedControlProps<T>) {
  const choose = (next: string) => {
    // Pressing the chosen one again gives "", and one is always chosen.
    const option = options.find((item) => item.value === next);
    if (option && !option.unavailable) onChange(option.value);
  };
  return (
    <ToggleGroup
      type="single"
      role="radiogroup"
      aria-label={label}
      spacing={0.5}
      value={value ?? ""}
      onValueChange={choose}
      className={cn(track({ variant }), className)}
    >
      {options.map(({ value: id, label: text, icon: Icon, unavailable }) => {
        const item = (
          <ToggleGroupItem
            key={id}
            value={id}
            // Not `disabled`: then nobody could reach the reason.
            aria-disabled={unavailable ? true : undefined}
            className={segment({ variant })}
          >
            {Icon ? <Icon className="sm:hidden" aria-hidden /> : null}
            <span className={cn(Icon && "max-sm:sr-only")}>{text}</span>
          </ToggleGroupItem>
        );
        if (!unavailable) return item;
        return (
          <Tooltip key={id}>
            <TooltipTrigger asChild>{item}</TooltipTrigger>
            <TooltipContent>{unavailable}</TooltipContent>
          </Tooltip>
        );
      })}
    </ToggleGroup>
  );
}
