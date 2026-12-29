import {
  Children,
  isValidElement,
  type ComponentProps,
  type ReactNode,
} from "react";
import { LuLoaderCircle } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Icons are components. A label is text, or an element such as a span. */
const isIcon = (part: ReactNode) =>
  isValidElement(part) && typeof part.type !== "string";

/** A label without an icon gives up 20 px of padding, so the button keeps its width. */
const spinnerRoom: Partial<Record<string, string>> = {
  default: "gap-1 has-[>svg]:px-1.5",
  sm: "gap-1 has-[>svg]:px-0.5",
  lg: "gap-1 has-[>svg]:px-3.5",
};

interface LoadingButtonProps extends Omit<
  ComponentProps<typeof Button>,
  "asChild"
> {
  isLoading?: boolean;
}

export function LoadingButton({
  isLoading = false,
  disabled,
  size = "default",
  className,
  children,
  ...props
}: LoadingButtonProps) {
  const parts = Children.toArray(children);
  const hasIcon = parts.some(isIcon);
  return (
    <Button
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      size={size}
      className={cn(
        isLoading && !hasIcon && spinnerRoom[size ?? "default"],
        className
      )}
      {...props}
    >
      {isLoading ? (
        <LuLoaderCircle className="size-4 animate-spin" aria-hidden />
      ) : null}
      {isLoading ? parts.filter((part) => !isIcon(part)) : children}
    </Button>
  );
}
