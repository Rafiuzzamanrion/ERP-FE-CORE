import { describe, expect, it } from "vitest";

import { brandLightness } from "../brand";
import { contrast } from "../contrast";

describe("contrast", () => {
  it("matches the known extremes", () => {
    expect(contrast([0, 0, 0], [0, 0, 100])).toBeCloseTo(21, 1);
    expect(contrast([0, 0, 50], [0, 0, 50])).toBe(1);
  });
});

describe("brandLightness", () => {
  it("keeps every hue readable in both themes", () => {
    for (let hue = 0; hue < 360; hue++) {
      const light = [hue, 72, brandLightness(hue, "light")] as const;
      const dark = [hue, 72, brandLightness(hue, "dark")] as const;
      // White text on it, and it as text on the page.
      expect(contrast(light, [0, 0, 100])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(light, [170, 20, 98])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(dark, [210, 25, 8])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(dark, [210, 22, 12])).toBeGreaterThanOrEqual(4.5);
    }
  });
});
