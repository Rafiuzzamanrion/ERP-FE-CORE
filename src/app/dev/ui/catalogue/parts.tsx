import type { ReactNode } from "react";

import { SectionHeader } from "@/components/shared/section-header";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/* These pages are a tool for developers, so their text is not in the messages. */

/** The look that the keyboard and the mouse give, frozen so that it can be seen. */
export const FOCUSED = "border-ring ring-[3px] ring-ring/40";
export const HOVERED = "bg-accent text-accent-foreground";

export function Group({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} data-group={id} className="scroll-mt-20 space-y-4">
      <SectionHeader title={title} description={description} />
      {children}
    </section>
  );
}

/** One component with its file name, in a card. */
export function Demo({
  name,
  children,
  className,
}: {
  name: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className="gap-3">
      <CardContent className="space-y-4">
        <h3 className="font-mono text-xs text-muted-foreground">{name}</h3>
        <div className={cn("flex flex-wrap items-start gap-4", className)}>
          {children}
        </div>
      </CardContent>
    </Card>
  );
}

/** One state of a component. */
export function State({
  name,
  children,
  className,
}: {
  name: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <p className="text-xs text-muted-foreground">{name}</p>
      {children}
    </div>
  );
}

/** Two demos next to each other on a wide screen. */
export function Pair({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      {children}
    </div>
  );
}
