import { LuBoxes } from "react-icons/lu";

import { site } from "@/config/site";
import { cn } from "@/lib/utils";

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 font-semibold", className)}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <LuBoxes className="size-4.5" aria-hidden />
      </span>
      <span className="truncate group-data-[collapsible=icon]:hidden">
        {site.name}
      </span>
    </span>
  );
}
