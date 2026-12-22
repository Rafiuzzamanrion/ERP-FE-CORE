import type { ComponentProps } from "react";
import {
  LuCircleCheck,
  LuCircleDashed,
  LuCircleX,
  LuInfo,
  LuTriangleAlert,
} from "react-icons/lu";

import { Badge } from "@/components/ui/badge";

const tones = {
  success: { variant: "success", icon: LuCircleCheck },
  warning: { variant: "warning", icon: LuTriangleAlert },
  danger: { variant: "destructive", icon: LuCircleX },
  info: { variant: "info", icon: LuInfo },
  neutral: { variant: "secondary", icon: LuCircleDashed },
} as const;

export type StatusTone = keyof typeof tones;

interface StatusBadgeProps extends Omit<
  ComponentProps<typeof Badge>,
  "variant" | "asChild"
> {
  tone: StatusTone;
}

/** Always an icon and a word, so the colour is never the only sign. */
export function StatusBadge({ tone, children, ...props }: StatusBadgeProps) {
  const { variant, icon: Icon } = tones[tone];
  return (
    <Badge variant={variant} {...props}>
      <Icon aria-hidden />
      {children}
    </Badge>
  );
}
