import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** Our own shadows, so that a later one replaces an earlier one. */
const twMerge = extendTailwindMerge({
  extend: { theme: { shadow: ["card", "primary", "popover", "dialog"] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
