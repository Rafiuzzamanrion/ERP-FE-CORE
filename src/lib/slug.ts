import slugify from "slugify";

/** For previews. The backend decides the slug that is stored. */
export function toSlug(text: string): string {
  return slugify(text, { lower: true, strict: true, trim: true });
}
