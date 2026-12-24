import { expect, it } from "vitest";

import { contrast } from "../contrast";

it("matches the known extremes", () => {
  expect(contrast([0, 0, 0], [0, 0, 100])).toBeCloseTo(21, 1);
  expect(contrast([0, 0, 50], [0, 0, 50])).toBe(1);
});
