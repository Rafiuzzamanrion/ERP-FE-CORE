import { expect, test, type Page } from "@playwright/test";

import {
  DEV_PASSWORD,
  enterCode,
  expectAccessible,
  expectSignedIn,
  phoneScreenshot,
  removeHrmGuests,
  signIn,
  watchConsole,
} from "./helpers";

const run = Date.now().toString(36);
const DEPARTMENT = `E2E Labs ${run}`;

// A wrong step fails at once, not after the whole test's time.
test.use({ actionTimeout: 15_000 });

test.afterAll(removeHrmGuests);

async function choose(page: Page, label: RegExp, option: RegExp) {
  await page.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option }).first().click();
  // A list that is still closing takes the focus back, which closes the next one.
  await expect(page.getByRole("option")).toHaveCount(0);
}

/** The first of next month, chosen in the calendar that is open. */
async function pickNextMonth(page: Page) {
  await page.getByRole("button", { name: /next month/i }).click();
  await page
    .getByRole("gridcell")
    .getByRole("button", { name: /\b1 \w+ 20/ })
    .first()
    .click();
}

test("an HR manager adds a department and an employee, and plans a move", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const problems = watchConsole(page);
  await signIn(page, "hr@dev.example.com", DEV_PASSWORD);
  await expect(page).toHaveURL(/\/app$/);
  await expectSignedIn(page);

  await test.step("add a department", async () => {
    await page.goto("/app/hrm/organization/departments");
    await page.getByRole("button", { name: "Add department" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/^Name/).fill(DEPARTMENT);
    await dialog.getByLabel(/^Code/).fill(`E2E-${run}`);
    await dialog.getByRole("button", { name: "Add", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(
      page.getByRole("button", { name: `Actions for ${DEPARTMENT}` })
    ).toBeVisible();
    await expectAccessible(page);
    await phoneScreenshot(page, "hrm-departments");
  });

  await test.step("add an employee", async () => {
    await page.goto("/app/hrm/employees");
    await expect(page.getByRole("table", { name: "Employees" })).toBeVisible();
    await expectAccessible(page);
    await phoneScreenshot(page, "hrm-employees");
    await page.getByRole("link", { name: "New employee" }).click();
    await page.getByLabel(/^First name/).fill("E2E");
    await page.getByLabel(/^Last name/).fill(run);
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByLabel(/^Joining date/).click();
    await page
      .locator("[data-today] button, [data-today=true]")
      .first()
      .click();
    await choose(page, /^Legal entity/, /./);
    await choose(page, /^Branch/, /Dhaka/);
    await choose(page, /^Department/, /Finance/i);
    await choose(page, /^Designation/, /./);
    await phoneScreenshot(page, "hrm-new-employee");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByLabel(/^Personal email/)).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "Add employee" }).click();
    await expect(page).toHaveURL(/\/employees\/[\w-]{36}\/overview$/);
    await expect(
      page.getByRole("heading", { level: 1, name: `E2E ${run}` })
    ).toBeVisible();
    await expectAccessible(page);
    await phoneScreenshot(page, "hrm-employee");
  });

  await test.step("upload a document", async () => {
    await page.getByRole("tab", { name: "Documents" }).click();
    await page.getByRole("button", { name: "Add document" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox", { name: /^Type/ }).click();
    await page.getByRole("option", { name: "Contract" }).click();
    await dialog.getByLabel(/^Title/).fill("Signed contract");
    await dialog.locator('input[type="file"]').setInputFiles({
      name: "contract.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%%EOF\n"),
    });
    await dialog.getByRole("button", { name: "Add document" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("contract.pdf")).toBeVisible();
    await expectAccessible(page);
    await phoneScreenshot(page, "hrm-documents");
  });

  await test.step("plan a move for next month", async () => {
    await page.getByRole("tab", { name: "Job" }).click();
    await page.getByRole("button", { name: "Schedule change" }).click();
    const dialog = page.getByRole("dialog", { name: "Schedule a job change" });
    await dialog.getByLabel(/^From/).click();
    await pickNextMonth(page);
    await dialog.getByRole("combobox", { name: /^Department/ }).click();
    await page.getByRole("option", { name: new RegExp(DEPARTMENT) }).click();
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toBeHidden();
    const planned = page
      .getByRole("list", { name: "Job history" })
      .getByRole("listitem")
      .first();
    await expect(planned).toContainText(DEPARTMENT);
    await expect(planned).toContainText(/From 01 /);
    await expectAccessible(page);
    await phoneScreenshot(page, "hrm-job");
  });
  expect(problems).toEqual([]);
});

test("an employee sees only their own record", async ({ page }) => {
  await signIn(page, "employee@dev.example.com", DEV_PASSWORD);
  await expect(page).toHaveURL(/\/app$/);
  await page.goto("/app/hrm/employees");
  const table = page.getByRole("table", { name: "Employees" });
  await expect(table.getByText("Dev Employee")).toBeVisible();
  // The heads, and one person.
  await expect(table.getByRole("row")).toHaveCount(2);
  await expect(page.getByRole("link", { name: "New employee" })).toHaveCount(0);
});

test("a company without HRM is told so", async ({ page }) => {
  const owner = "owner2@dev.example.com";
  const since = Date.now() - 1000;
  await signIn(page, owner, DEV_PASSWORD);
  await enterCode(page, owner, since);
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("link", { name: "Employees" })).toHaveCount(0);
  await page.goto("/app/hrm/employees");
  await expect(
    page.getByRole("heading", { name: "Not in your plan" })
  ).toBeVisible();
  await phoneScreenshot(page, "hrm-not-in-plan");
});
