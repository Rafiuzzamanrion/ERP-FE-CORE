import { expect, it } from "vitest";

import { badgeColor } from "../badge-color";

const ids = Array.from({ length: 200 }, (_, n) => `0193f0c2-7a10-${n}`);

it("gives a company the same colour every time", () => {
  for (const id of ids) expect(badgeColor(id)).toBe(badgeColor(id));
  expect(badgeColor("t1")).toBe("bg-badge-4 text-badge-4-foreground");
});

it("uses all six colours", () => {
  expect(new Set(ids.map(badgeColor)).size).toBe(6);
});
