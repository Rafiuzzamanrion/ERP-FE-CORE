import { site } from "@/config/site";
import { cn } from "@/lib/utils";

export function Brand({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "flex items-center gap-2.5 text-[15px] font-bold tracking-tight",
        className
      )}
    >
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-brand text-base font-extrabold text-brand-foreground"
        aria-hidden
      >
        {site.shortName.charAt(0)}
      </span>
      <span className="truncate group-data-[collapsible=icon]:sr-only">
        {site.shortName}
      </span>
    </span>
  );
}
