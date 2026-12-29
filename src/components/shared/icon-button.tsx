import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface IconButtonProps extends ComponentProps<typeof Button> {
  /** Read by screen readers, and shown as the tooltip. */
  label: string;
  /** A mark for something new. The label has to say it too. */
  hasDot?: boolean;
}

export function IconButton({
  label,
  hasDot = false,
  className,
  children,
  ...props
}: IconButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          className={cn(hasDot && "relative", className)}
          {...props}
        >
          {children}
          {hasDot ? (
            <span
              data-slot="dot"
              className="absolute end-2 top-2 size-1.75 rounded-full bg-destructive outline-2 outline-card"
              aria-hidden
            />
          ) : null}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
