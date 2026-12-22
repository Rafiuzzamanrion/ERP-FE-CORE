import { contrast, type Hsl } from "./contrast";

const SATURATION = 72;
/** A little above the 4.5 that WCAG asks for. */
const TARGET = 4.7;

// Start at the lightness of our own brand, and move away from the surfaces that the
// colour appears on until it can be read on all of them.
const themes: Record<
  "light" | "dark",
  { start: number; step: number; surfaces: Hsl[] }
> = {
  light: {
    start: 28,
    step: -1,
    surfaces: [
      [0, 0, 100],
      [170, 20, 98],
    ],
  },
  dark: {
    start: 45,
    step: 1,
    surfaces: [
      [210, 25, 8],
      [210, 22, 12],
    ],
  },
};

/** The lightness at which a brand hue is readable in that theme. */
export function brandLightness(hue: number, theme: "light" | "dark"): number {
  const { start, step, surfaces } = themes[theme];
  let lightness = start;
  while (
    lightness > 0 &&
    lightness < 100 &&
    surfaces.some(
      (surface) => contrast([hue, SATURATION, lightness], surface) < TARGET
    )
  ) {
    lightness += step;
  }
  return lightness;
}
