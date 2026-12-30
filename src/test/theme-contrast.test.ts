import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { contrast, type Hsl } from "@/lib/contrast";

const css = readFileSync("src/app/globals.css", "utf8");

function tokensOf(selector: string): Map<string, string> {
  const block = css.split(`${selector} {`)[1]?.split("\n}")[0] ?? "";
  return new Map(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((match) => [
      match[1] ?? "",
      match[2] ?? "",
    ])
  );
}

const light = tokensOf(":root");
const themes = { light, dark: new Map([...light, ...tokensOf(".dark")]) };

function read(tokens: Map<string, string>, name: string): Hsl {
  const value = tokens.get(name) ?? "";
  const match = /^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(value);
  if (!match) throw new Error(`--${name} is not a plain HSL colour: ${value}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

const TEXT = 4.5;
const SHAPE = 3;
const surfaces = ["background", "card", "popover"];

const pairs: [string, string, number][] = [
  // Every token that has a -foreground partner.
  ...[...light.keys()]
    .filter((name) => light.has(`${name}-foreground`))
    .map((name): [string, string, number] => [
      `${name}-foreground`,
      name,
      TEXT,
    ]),
  ["primary-foreground", "primary-hover", TEXT],
  ["muted-foreground", "brand-soft", TEXT],
  ...["success", "warning", "info", "destructive"].map(
    (tone): [string, string, number] => ["foreground", `${tone}-soft`, TEXT]
  ),
  // Text that sits straight on a surface.
  ...surfaces.flatMap((surface) =>
    [
      "foreground",
      "muted-foreground",
      "primary",
      "brand",
      "destructive",
      "success",
      "warning",
      "info",
    ].map((text): [string, string, number] => [text, surface, TEXT])
  ),
  // Text on a quiet fill: segmented controls, badges, the bars of the shell.
  ...["muted", "secondary", "accent"].flatMap(
    (surface): [string, string, number][] => [
      ["foreground", surface, TEXT],
      ["muted-foreground", surface, TEXT],
    ]
  ),
  ...["sidebar", "sidebar-accent"].flatMap(
    (surface): [string, string, number][] => [
      ["foreground", surface, TEXT],
      ["muted-foreground", surface, TEXT],
      ["sidebar-foreground", surface, TEXT],
    ]
  ),
  ...["success", "warning", "info", "destructive"].map(
    (tone): [string, string, number] => [tone, `${tone}-soft`, TEXT]
  ),
  // Outlines and marks that carry meaning.
  ...surfaces.flatMap((surface): [string, string, number][] => [
    ["input", surface, SHAPE],
    ["ring", surface, SHAPE],
  ]),
  ["sidebar-ring", "sidebar", SHAPE],
  // Decoration, but it has to be seen: `muted` is almost the page colour in light.
  ["skeleton", "background", 1.1],
  ...["background", "card"].flatMap((surface) =>
    [1, 2, 3, 4, 5].map((n): [string, string, number] => [
      `chart-${n}`,
      surface,
      SHAPE,
    ])
  ),
];

describe.each(Object.entries(themes))("%s theme", (_, tokens) => {
  it.each(pairs)("%s on %s is at least %d", (front, back, minimum) => {
    const ratio = contrast(read(tokens, front), read(tokens, back));
    expect(ratio).toBeGreaterThanOrEqual(minimum);
  });
});

it("defines the same colours in both themes", () => {
  const dark = tokensOf(".dark");
  const missing = [...light.keys()].filter(
    (name) => !dark.has(name) && name !== "radius"
  );
  expect(missing).toEqual([]);
});

it("has the tokens that the design system asks for", () => {
  const names = [
    ...["brand", "brand-soft"].flatMap((name) => [name, `${name}-foreground`]),
    ...["success", "warning", "info", "destructive"].map((t) => `${t}-soft`),
    ...[1, 2, 3, 4, 5, 6].map((n) => `badge-${n}`),
    ...["card", "primary", "popover", "dialog"].map((n) => `shadow-${n}`),
  ];
  expect(names.filter((name) => !light.has(name))).toEqual([]);
  // The logo and your own avatar use the brand colour.
  expect(light.has("highlight")).toBe(false);
});
