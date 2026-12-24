import { cn } from "@/lib/utils";

interface CodeProps {
  /** A code or an id, such as an address or a run number. */
  children: string | null;
  className?: string;
}

/** A code that somebody may have to read letter by letter. */
export function Code({ children, className }: CodeProps) {
  if (!children) return "–";
  return (
    <span className={cn("font-mono text-[13px] wrap-anywhere", className)}>
      {children}
    </span>
  );
}
