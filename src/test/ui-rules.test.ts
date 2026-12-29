import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/* DESIGN_SYSTEM, "Component sizes, shapes and states": one look for each state. */

const files = (folder: string) =>
  readdirSync(join(process.cwd(), folder), {
    recursive: true,
    encoding: "utf8",
  })
    .filter((name) => /\.tsx?$/.test(name) && !name.includes("test"))
    .map((name) => join(folder, name));

const using = (pattern: RegExp, folder: string) =>
  files(folder).filter((file) => pattern.test(readFileSync(file, "utf8")));

describe("UI rules", () => {
  it("has one focus ring", () => {
    expect(using(/\bring-offset|\bring-[12]\b/, "src/components")).toEqual([]);
  });

  it("uses only our own shadows", () => {
    expect(using(/\bshadow-(2?xs|sm|md|lg|x+l|2xl|inner)\b/, "src")).toEqual(
      []
    );
  });

  it("never blurs what is behind a dialog", () => {
    expect(using(/\bbackdrop-blur/, "src/components")).toEqual([]);
  });
});
