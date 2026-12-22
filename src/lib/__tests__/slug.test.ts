import { expect, it } from "vitest";

import { toSlug } from "../slug";

it.each([
  ["Dev Company Ltd.", "dev-company-ltd"],
  ["  Café & Co  ", "cafe-and-co"],
])("turns %j into a slug", (text, slug) => {
  expect(toSlug(text)).toBe(slug);
});
