import type { ComponentProps } from "react";
import { LuLoaderCircle } from "react-icons/lu";

import { Button } from "@/components/ui/button";

interface LoadingButtonProps extends Omit<
  ComponentProps<typeof Button>,
  "asChild"
> {
  isLoading?: boolean;
}

export function LoadingButton({
  isLoading = false,
  disabled,
  children,
  ...props
}: LoadingButtonProps) {
  return (
    <Button disabled={disabled || isLoading} aria-busy={isLoading} {...props}>
      {isLoading ? (
        <LuLoaderCircle className="animate-spin" aria-hidden />
      ) : null}
      {children}
    </Button>
  );
}
