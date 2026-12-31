import {
  expect,
  test,
  type Browser,
  type Locator,
  type Page,
} from "@playwright/test";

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
const OFFICER = "officer@dev.example.com";
const MANAGER = "hr@dev.example.com";
const OWNER = "owner@dev.example.com";
const EMPLOYEE = "employee@dev.example.com";

// Each test has an employee of its own, but they share the accounts: one worker.
test.use({ actionTimeout: 15_000 });

test.beforeAll(removeHrmGuests);
test.afterAll(removeHrmGuests);

const people = new Map<string, Page>();
const watched: string[][] = [];

/** Each person has a browser of their own, and signs in once. */
async function as(browser: Browser, email: string): Promise<Page> {
  const known = people.get(email);
  if (known) return known;
  const page = await (await browser.newContext()).newPage();
  page.setDefaultTimeout(15_000);
  watched.push(watchConsole(page));
  const since = Date.now() - 1000;
  await signIn(page, email, DEV_PASSWORD);
  // Only owners and administrators need a code.
  if (email === OWNER) await enterCode(page, email, since);
  await expect(page).toHaveURL(/\/app$/);
  await expectSignedIn(page);
  people.set(email, page);
  return page;
}

test.afterAll(async () => {
  for (const page of people.values()) await page.context().close();
});

async function choose(
  page: Page,
  within: Page | Locator,
  label: RegExp,
  option: RegExp
) {
  await within.getByRole("combobox", { name: label }).click();
  await page.getByRole("option", { name: option }).first().click();
  // A list that is still closing takes the focus back, which closes the next one.
  await expect(page.getByRole("option")).toHaveCount(0);
}

const today = (page: Page) =>
  page.locator("[data-today] button, [data-today=true]").first().click();

/** Somebody who reports to the owner, so that the owner is the first to approve. */
async function addEmployee(page: Page, name: string) {
  await page.goto("/app/hrm/employees/new");
  await page.getByLabel(/^First name/).fill("E2E");
  await page.getByLabel(/^Last name/).fill(name);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByLabel(/^Joining date/).click();
  await today(page);
  await choose(page, page, /^Legal entity/, /./);
  await choose(page, page, /^Branch/, /Dhaka/);
  await choose(page, page, /^Department/, /Finance/i);
  await choose(page, page, /^Designation/, /Accountant/);
  await page.getByRole("combobox", { name: /^Manager/ }).click();
  await page
    .getByPlaceholder(/Search/)
    .last()
    .fill("Dev Owner");
  await page.getByRole("option", { name: /Dev Owner/ }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByLabel(/^Personal email/)).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Add employee" }).click();
  await expect(page).toHaveURL(/\/employees\/[\w-]{36}\/overview$/);
  return page.url().replace(/\/overview$/, "");
}

async function askForPromotion(page: Page, employee: string) {
  await page.goto(`${employee}/overview`);
  await page.getByRole("button", { name: "Actions", exact: true }).click();
  await page.getByRole("menuitem", { name: "Promotion" }).click();
  const dialog = page.getByRole("dialog", { name: "Promotion" });
  await dialog.getByLabel(/^From/).click();
  await today(page);
  await choose(page, dialog, /^Designation/, /Team lead/);
  await dialog.getByLabel(/^Reason/).fill("E2E good work");
  return dialog;
}

const send = async (dialog: Locator) => {
  await dialog.getByRole("button", { name: "Send for approval" }).click();
  await expect(dialog).toBeHidden();
};

async function openTask(page: Page, name: string) {
  await page.goto("/app/approvals");
  await page
    .getByRole("table", { name: "Waiting for me" })
    .getByRole("button", { name: new RegExp(`E2E ${name}`) })
    .click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("Accountant → Team lead")).toBeVisible();
  return sheet;
}

async function approve(page: Page, name: string) {
  const sheet = await openTask(page, name);
  await sheet.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(sheet).toBeHidden();
}

test("a promotion goes to the line manager, then to HR, and is applied", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const officer = await as(browser, OFFICER);
  const name = `promote ${run}`;
  const employee = await addEmployee(officer, name);
  const dialog = await askForPromotion(officer, employee);
  await expectAccessible(officer);
  await phoneScreenshot(officer, "lifecycle-form");
  await send(dialog);

  await officer.goto(`${employee}/changes`);
  await expect(officer.getByText("Pending approval")).toBeVisible();
  await expect(officer.getByText("Accountant → Team lead")).toBeVisible();
  await expectAccessible(officer);
  await phoneScreenshot(officer, "hrm-changes");

  const owner = await as(browser, OWNER);
  const sheet = await openTask(owner, name);
  await expectAccessible(owner);
  await phoneScreenshot(owner, "approval-sheet");
  await sheet.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(sheet).toBeHidden();

  await approve(await as(browser, MANAGER), name);

  // The answer goes through the message queue.
  await expect(async () => {
    await officer.goto(`${employee}/overview`);
    await expect(officer.getByText("Team lead").first()).toBeVisible({
      timeout: 2000,
    });
  }).toPass({ timeout: 30_000 });
  await officer.goto("/app/hrm/lifecycle/applied");
  await expect(
    officer.getByRole("row", { name: new RegExp(`E2E ${name}`) })
  ).toBeVisible();
  await expectAccessible(officer);
  await phoneScreenshot(officer, "lifecycle-applied");
});

test("a rejection needs a comment, which the requester can read", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const officer = await as(browser, OFFICER);
  const name = `reject ${run}`;
  const employee = await addEmployee(officer, name);
  await send(await askForPromotion(officer, employee));

  const owner = await as(browser, OWNER);
  const sheet = await openTask(owner, name);
  await sheet.getByRole("button", { name: "Reject", exact: true }).click();
  await expect(sheet.getByText("Say why you reject it")).toBeVisible();
  await sheet.getByLabel("Comment").fill("E2E too early");
  await sheet.getByRole("button", { name: "Reject", exact: true }).click();
  await expect(sheet).toBeHidden();

  await expect(async () => {
    await officer.goto(`${employee}/changes`);
    await expect(officer.getByText("E2E too early")).toBeVisible({
      timeout: 2000,
    });
    await expect(
      officer.getByText("Rejected", { exact: true }).first()
    ).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 30_000 });
  await officer.goto(`${employee}/overview`);
  await expect(officer.getByText("Accountant").first()).toBeVisible();
});

test("a delegate approves while the manager is away", async ({ browser }) => {
  test.setTimeout(180_000);
  const owner = await as(browser, OWNER);
  await owner.goto("/app/approvals/delegations");
  await owner
    .getByRole("button", { name: "Let somebody approve" })
    .first()
    .click();
  const form = owner.getByRole("dialog");
  await form.getByRole("combobox", { name: /Approves instead/ }).click();
  await owner.getByRole("option", { name: "Dev Employee" }).click();
  for (const label of [/^First day/, /^Last day/]) {
    await form.getByLabel(label).click();
    await today(owner);
  }
  await form.getByLabel(/^Reason/).fill("E2E away");
  await expectAccessible(owner);
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
  await phoneScreenshot(owner, "delegations");

  const officer = await as(browser, OFFICER);
  const name = `delegate ${run}`;
  const employee = await addEmployee(officer, name);
  await send(await askForPromotion(officer, employee));

  const delegate = await as(browser, EMPLOYEE);
  await delegate.goto("/app/approvals");
  await expect(
    delegate.getByText(/You approve for Dev Owner until/)
  ).toBeVisible();
  await expect(
    delegate.getByText("For Dev Owner", { exact: true })
  ).toBeVisible();
  await expectAccessible(delegate);
  await phoneScreenshot(delegate, "approvals-waiting");
  await approve(delegate, name);
  await approve(await as(browser, MANAGER), name);
});

test("an import checks first, and takes only the good rows", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const officer = await as(browser, OFFICER);
  await officer.goto("/app/hrm/employees");
  await officer.getByRole("link", { name: "Import" }).click();
  await expect(officer.getByLabel("File", { exact: true })).toBeAttached();
  await expectAccessible(officer);
  const template = officer.waitForEvent("download");
  await officer.getByRole("button", { name: "Download template" }).click();
  expect((await template).suggestedFilename()).toMatch(/\.xlsx$/);

  const heads = [
    ...["First name *", "Last name", "Joining date *", "Status *"],
    ...["Employment type *", "Branch *", "Department *", "Designation *"],
  ];
  const row = (last: string, day: string, department: string) => [
    "E2E",
    last,
    day,
    "active",
    "permanent",
    "HO",
    department,
    "Accountant",
  ];
  const rows = [
    row(`good1 ${run}`, "2026-12-01", "FIN"),
    row(`good2 ${run}`, "2026-12-02", "FIN"),
    row(`good3 ${run}`, "2026-12-03", "FIN"),
    row(`bad1 ${run}`, "not a day", "FIN"),
    row(`bad2 ${run}`, "2026-12-04", "NOWHERE"),
  ];
  await officer.locator('input[type="file"]').setInputFiles({
    name: `e2e-${run}.csv`,
    mimeType: "text/csv",
    buffer: Buffer.from([heads, ...rows].map((r) => r.join(",")).join("\n")),
  });
  await officer.getByRole("button", { name: "Upload and check" }).click();
  await expect(officer).toHaveURL(/\/import\/[\w-]{36}$/);
  const results = officer.getByRole("table", { name: /./ });
  await expect(results.getByRole("row")).toHaveCount(3);
  await expectAccessible(officer);
  await phoneScreenshot(officer, "import-check");
  const errors = officer.waitForEvent("download");
  await officer
    .getByRole("button", { name: "Download rows with errors" })
    .click();
  expect((await errors).suggestedFilename()).toMatch(/\.xlsx$/);

  await officer.getByRole("button", { name: "Import valid rows" }).click();
  await officer
    .getByRole("alertdialog", { name: "Import 3 employees?" })
    .getByRole("button", { name: "Import valid rows" })
    .click();
  await expect(officer.getByText("Done", { exact: true })).toBeVisible({
    timeout: 30_000,
  });
  await officer.goto(`/app/hrm/employees?search=${run}`);
  await expect(
    officer.getByRole("link", { name: new RegExp(`E2E good\\d ${run}`) })
  ).toHaveCount(3);
  await expect(
    officer.getByRole("link", { name: new RegExp(`E2E bad\\d ${run}`) })
  ).toHaveCount(0);
});

test("an unknown filter in the address is ignored", async ({ browser }) => {
  const officer = await as(browser, OFFICER);
  await officer.goto("/app/hrm/employees?q=x&page=abc");
  const table = officer.getByRole("table", { name: "Employees" });
  await expect(table.getByRole("row").nth(5)).toBeVisible();
});

test("the workflow settings and the lists are in order", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const owner = await as(browser, OWNER);
  await owner.goto("/app/settings/approvals");
  await expect(owner.getByRole("table").first()).toBeVisible();
  await expectAccessible(owner);
  await phoneScreenshot(owner, "approval-settings");
  await owner.getByRole("button", { name: "New workflow" }).click();
  await expect(owner.getByRole("dialog")).toBeVisible();
  await expectAccessible(owner);
  await phoneScreenshot(owner, "workflow-editor");
  await owner.goto("/app/hrm/settings/probation");
  await expect(owner.getByLabel(/Months of probation/)).toBeVisible();
  await expectAccessible(owner);
  const officer = await as(browser, OFFICER);
  for (const tab of ["due", "pending", "scheduled"]) {
    await officer.goto(`/app/hrm/lifecycle/${tab}`);
    await expect(officer.getByRole("tab", { selected: true })).toBeVisible();
    await expect(officer.getByRole("status")).toHaveCount(0);
    await expectAccessible(officer);
    await phoneScreenshot(officer, `lifecycle-${tab}`);
  }
  expect(watched.flat()).toEqual([]);
});
