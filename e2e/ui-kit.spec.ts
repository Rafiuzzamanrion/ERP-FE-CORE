import { expect, test, type Page } from "@playwright/test";

import { expectAccessible, phoneScreenshot, watchConsole } from "./helpers";

/*
 * Runs on the development server only: /dev/ui does not exist in production.
 * The pictures in ui-kit.spec.ts-snapshots are what the owner approved. After a
 * wanted change, look at the difference and then run it with --update-snapshots.
 */

const groups = [
  "foundations",
  "actions",
  "forms",
  "feedback",
  "overlays",
  "navigation",
  "data",
  "records",
  "charts",
  "layout",
];

/** The button that opens it, and what opens. */
const overlays = [
  ["Open modal", "dialog"],
  ["Open form", "dialog"],
  ["Open form with rules", "dialog"],
  ["Open confirmation", "alertdialog"],
  ["Sheet, right", "dialog"],
  ["Sheet, bottom", "dialog"],
  ["Open menu", "menu"],
  ["Open popover", "dialog"],
  ["A tooltip, after 300 ms", "tooltip"],
  ["Search people, runs, settings…", "dialog"],
] as const;

const picture = {
  stylePath: "e2e/ui-kit.css",
  animations: "disabled",
  // Not a ratio: in a tall picture that would let a whole broken field pass.
  maxDiffPixels: 20,
  threshold: 0.05,
} as const;

/** Framer Motion tells developers that reduced motion is on. Here we asked for it. */
const isReal = (problem: string) =>
  !problem.includes("motion.dev/troubleshooting/reduced-motion-disabled");

async function open(page: Page, path: string, heading: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // The cards fade in, and faint text would fail. Radix hides its inputs on purpose.
  await page.waitForFunction(() =>
    [...document.querySelectorAll(':not(input)[style*="opacity"]')].every(
      (element) => getComputedStyle(element).opacity === "1"
    )
  );
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`UI kit, ${theme}`, () => {
    // Without it the bars and lines are still growing when the picture is taken.
    test.use({
      colorScheme: theme,
      contextOptions: { reducedMotion: "reduce" },
    });

    test("every group looks as approved", async ({ page }) => {
      test.setTimeout(180_000);
      const problems = watchConsole(page);
      await open(page, "/dev/ui", "UI kit");
      // An empty chart would only be compared with its own empty picture.
      const charts = page.locator('[data-group="charts"] .recharts-surface');
      await expect(charts).toHaveCount(7);
      for (const chart of await charts.all()) await expect(chart).toBeVisible();
      const drawn = page.locator(
        ".recharts-bar-rectangle path, .recharts-line-curve, .recharts-area-area"
      );
      await expect(drawn.first()).toBeVisible();
      for (const shape of await drawn.all()) {
        expect((await shape.boundingBox())?.height).toBeGreaterThan(5);
      }
      for (const group of groups) {
        await expect
          .soft(page.locator(`[data-group="${group}"]`))
          .toHaveScreenshot(`${group}-${theme}.png`, picture);
      }
      expect(problems.filter(isReal)).toEqual([]);
    });

    test("every overlay looks as approved", async ({ page }) => {
      test.setTimeout(180_000);
      await open(page, "/dev/ui", "UI kit");
      for (const [name, role] of overlays) {
        const trigger = page.getByRole("button", { name, exact: true });
        await trigger.scrollIntoViewIfNeeded();
        if (role === "tooltip") await trigger.hover();
        else await trigger.click();
        const overlay = page.getByRole(role).last();
        await expect(overlay).toBeVisible();
        const file = name.toLowerCase().replace(/[^a-z]+/g, "-");
        const target =
          role === "tooltip"
            ? page.locator('[data-slot="tooltip-content"]')
            : overlay;
        await expect
          .soft(target)
          .toHaveScreenshot(`overlay-${file}-${theme}.png`, picture);
        await page.keyboard.press("Escape");
        await expect(target).toBeHidden();
      }
    });

    for (const [path, name, heading] of [
      ["/dev/ui", "ui-kit", "UI kit"],
      ["/dev/ui/reference", "reference", "December 2026 payroll"],
    ] as const) {
      test(`${name} is accessible`, async ({ page }) => {
        test.setTimeout(120_000);
        const problems = watchConsole(page);
        await open(page, path, heading);
        await expectAccessible(page);
        await page.screenshot({
          path: `e2e/screenshots/${name}-desktop-${theme}.png`,
          fullPage: true,
        });
        if (theme === "light") await phoneScreenshot(page, name);
        expect(problems.filter(isReal)).toEqual([]);
      });
    }
  });
}
