import { expect, it } from "vitest";

import { findColors } from "../../scripts/check-colors.mjs";

const join = (...parts: string[]) => parts.join("");

it.each([
  [join("#", "0f766e"), "hex colour"],
  [join("rgb", "(0 0 0)"), "colour function"],
  [join("bg-red", "-500"), "Tailwind palette class"],
  [join("hover:text", "-white"), "Tailwind palette class"],
])("finds %s", (text, name) => {
  expect(findColors(`<div className="${text}" />`)).toMatchObject([
    { line: 1, name },
  ]);
});

it.each([
  "bg-primary/90",
  "text-success-foreground",
  "a #1 choice",
  "/#token=",
])("allows %s", (text) => expect(findColors(text)).toEqual([]));
