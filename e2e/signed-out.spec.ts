import { expect, test } from "@playwright/test";

import {
  expectAccessible,
  phoneScreenshot,
  removeGuests,
  watchConsole,
} from "./helpers";

test.afterAll(removeGuests);

const screens = [
  ["/login", "login", "Sign in"],
  ["/register", "register", "Register your company"],
  ["/forgot-password", "forgot-password", "Forgot your password?"],
  ["/reset-password#token=x", "reset-password", "Choose a new password"],
  ["/accept-invite#token=x", "accept-invite", "Accept your invitation"],
  ["/accept-invite", "broken-link", "This link does not work"],
] as const;

for (const [path, name, heading] of screens) {
  test(`${name}: accessible, fits a phone, clean console`, async ({ page }) => {
    const problems = watchConsole(page);
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expectAccessible(page);
    await phoneScreenshot(page, name);
    expect(problems).toEqual([]);
  });
}

test("login is accessible in the dark theme too", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/login");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expectAccessible(page);
});

test("private pages ask to sign in, and remember where to go", async ({
  page,
}) => {
  await page.goto("/app/settings/users");
  await expect(page).toHaveURL("/login?next=%2Fapp%2Fsettings%2Fusers");
});

test("a wrong password is explained", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel(/^Email or phone/).fill("nobody@example.com");
  await page.getByLabel(/^Password/).fill("not-the-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText(
    "not correct"
  );
});

const kit = [
  ["/dev/ui", "ui-kit", "UI kit"],
  ["/dev/ui/reference", "reference", "December 2026 payroll"],
] as const;

for (const theme of ["light", "dark"] as const) {
  for (const [path, name, heading] of kit) {
    test(`the UI kit has an accessible ${name} in ${theme}`, async ({
      page,
    }) => {
      const problems = watchConsole(page);
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(path);
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
      // The cards fade in, and faint text would fail. Radix hides its inputs on purpose.
      await page.waitForFunction(() =>
        [...document.querySelectorAll(':not(input)[style*="opacity"]')].every(
          (element) => getComputedStyle(element).opacity === "1"
        )
      );
      await expectAccessible(page);
      await page.screenshot({
        path: `e2e/screenshots/${name}-desktop-${theme}.png`,
        fullPage: true,
      });
      if (theme === "light") await phoneScreenshot(page, name);
      expect(problems).toEqual([]);
    });
  }
}
