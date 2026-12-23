import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { SectionHeader } from "./section-header";

interface SectionCardProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** One topic of a settings or details page. */
export function SectionCard({
  title,
  description,
  actions,
  children,
  className,
}: SectionCardProps) {
  return (
    <Card className={cn("gap-5", className)}>
      <CardContent className="space-y-5">
        <SectionHeader
          title={title}
          description={description}
          actions={actions}
        />
        {children}
      </CardContent>
    </Card>
  );
}
