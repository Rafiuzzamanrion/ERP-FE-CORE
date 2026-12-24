/** Written out, so that Tailwind finds the classes. */
const BADGES = [
  "bg-badge-1 text-badge-1-foreground",
  "bg-badge-2 text-badge-2-foreground",
  "bg-badge-3 text-badge-3-foreground",
  "bg-badge-4 text-badge-4-foreground",
  "bg-badge-5 text-badge-5-foreground",
  "bg-badge-6 text-badge-6-foreground",
] as const;

/** The badge colour of a company: always the same one for the same id. */
export function badgeColor(id: string): (typeof BADGES)[number] {
  let hash = 0;
  for (const letter of id) {
    hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) >>> 0;
  }
  return BADGES[hash % BADGES.length] ?? BADGES[0];
}
