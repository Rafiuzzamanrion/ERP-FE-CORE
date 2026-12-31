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
  newGuest,
  phoneScreenshot,
  readLink,
  register,
  removeGuests,
  signIn,
  watchConsole,
} from "./helpers";

/** One company goes through all of this, so each test builds on the one before. */
test.describe.configure({ mode: "serial", timeout: 180_000 });

const boss = newGuest("admin");
const worker = newGuest("member", "E2E Member");
const PLATFORM = "platform@dev.example.com";
const ROLE = "E2E Auditor";

let owner: Page;
let member: Page;
let platform: Page;
let problems: string[];

const newPage = async (browser: Browser) =>
  (await browser.newContext()).newPage();

const menu = (page: Page) =>
  page.locator('[data-slot="sidebar-content"]').getByRole("link");

const row = (page: Page, text: string) =>
  page.getByRole("row").filter({ hasText: text });

async function chooseAction(page: Page, of: string, name: string) {
  await row(page, of).getByRole("button", { name: "Actions" }).click();
  await page.getByRole("menuitem", { name }).click();
}

/** Presses the button in the open dialog, and waits until the dialog is gone. */
async function confirm(page: Page, name: string) {
  const dialog: Locator = page
    .getByRole("dialog")
    .or(page.getByRole("alertdialog"));
  await dialog.getByRole("button", { name, exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

/** Opens each page, and checks it for everyone and on a phone. */
async function checkPages(page: Page, area: string, paths: string[]) {
  for (const path of paths) {
    await page.goto(`${area}/${path}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectSignedIn(page);
    await expect(page.locator('main [data-slot="skeleton"]')).toHaveCount(0);
    await expectAccessible(page);
    const name = `${area}-${path}`.replace(/^\//, "").replaceAll("/", "-");
    await phoneScreenshot(page, name);
  }
}

test.beforeAll(async ({ browser }) => {
  owner = await newPage(browser);
  problems = watchConsole(owner);
  const since = Date.now() - 1000;
  await register(owner, boss);
  await enterCode(owner, boss.email, since);
  await expect(owner).toHaveURL(/\/app$/);
});

test.afterAll(async () => {
  await Promise.all([owner, member, platform].map((p) => p?.context().close()));
  await removeGuests();
});

test("invite a user, who joins and signs in", async ({ browser }) => {
  const since = Date.now() - 1000;
  await owner.goto("/app/settings/users");
  await owner.getByRole("button", { name: "Invite user" }).click();
  const dialog = owner.getByRole("dialog");
  await dialog.getByLabel(/^Name/).fill(worker.name);
  await dialog.getByLabel(/^Email/).fill(worker.email);
  await dialog.getByRole("checkbox", { name: "Employee" }).click();
  await expectAccessible(owner);
  await confirm(owner, "Send invitation");
  await expect(row(owner, worker.email)).toContainText("Invited");

  member = await newPage(browser);
  await member.goto(await readLink("/accept-invite", worker.email, since));
  await member.getByLabel(/^Password/).fill(worker.password);
  await member.getByRole("checkbox").click();
  await member.getByRole("button", { name: "Join company" }).click();
  await expect(member).toHaveURL(/\/login$/);
  await signIn(member, worker.email, worker.password);
  await expect(member).toHaveURL(/\/app$/);
  await expect(menu(member)).toHaveText([
    /Dashboard/,
    /Approvals/,
    /Employees/,
    /Lifecycle/,
    /Notifications/,
    /My account/,
  ]);
});

test("every settings page is accessible and fits a phone", async () => {
  await checkPages(owner, "/app/settings", [
    ...["users", "roles", "roles/new", "audit"],
    ...["company", "notifications", "account"],
  ]);
});

test("a custom role changes the menu of who gets it", async () => {
  await owner.goto("/app/settings/roles");
  await owner.getByRole("link", { name: "New role" }).click();
  await owner.getByLabel(/^Name/).fill(ROLE);
  // Only the Owner role may hold this one.
  await expect(
    owner.getByRole("checkbox", { name: /^Manage the company/ })
  ).toBeDisabled();
  await owner.getByRole("checkbox", { name: "See the audit log" }).click();
  await owner.getByRole("button", { name: "Create role" }).click();
  await expect(row(owner, ROLE)).toContainText("Custom");

  await owner.goto("/app/settings/users");
  await chooseAction(owner, worker.email, "Change roles");
  await owner.getByRole("dialog").getByRole("checkbox", { name: ROLE }).click();
  await confirm(owner, "Save roles");
  await expect(row(owner, worker.email)).toContainText(ROLE);

  await member.reload();
  await menu(member).filter({ hasText: "Audit log" }).click();
  await expect(member).toHaveURL(/\/app\/settings\/audit$/);
  await chooseAction(member, "Roles of a user changed", "Show details");
  await expect(member.getByRole("dialog")).toContainText("After");
  await expectAccessible(member);
  await member.keyboard.press("Escape");

  // Somebody has the role now, so it stays.
  await owner.goto("/app/settings/roles");
  await chooseAction(owner, ROLE, "Delete");
  await expect(owner.getByText(/1 person has the role/)).toBeVisible();
});

test("the audit log shows who signed in", async () => {
  await owner.goto("/app/settings/audit?action=auth.");
  await expect(row(owner, "Signed in").first()).toBeVisible();
  await expect(row(owner, "Company registered")).toHaveCount(0);
});

test("the audit log can be saved as an Excel file", async () => {
  await owner.goto("/app/settings/audit?search=E2E");
  const download = owner.waitForEvent("download");
  await owner.getByRole("button", { name: "Export to Excel" }).click();
  expect((await download).suggestedFilename()).toMatch(/^audit-log-.*\.xlsx$/);
});

test("a deactivated user is out until reactivated", async () => {
  await owner.goto("/app/settings/users");
  await chooseAction(owner, worker.email, "Deactivate");
  await confirm(owner, "Deactivate");
  await expect(row(owner, worker.email)).toContainText("Deactivated");
  await member.goto("/app");
  await expect(menu(member).filter({ hasText: "Audit log" })).toHaveCount(0);

  await chooseAction(owner, worker.email, "Reactivate");
  await confirm(owner, "Reactivate");
  await expect(row(owner, worker.email)).toContainText("Active");
  await member.context().clearCookies();
  await signIn(member, worker.email, worker.password);
  await expect(member).toHaveURL(/\/app$/);
  await expect(menu(member).filter({ hasText: "Audit log" })).toBeVisible();
});

test("a new password signs out the other session", async ({ browser }) => {
  const other = await newPage(browser);
  await signIn(other, worker.email, worker.password);
  await expect(other).toHaveURL(/\/app$/);

  await member.goto("/app/settings/account");
  const sessions = member.getByRole("button", { name: /^Sign out: / });
  await expect(sessions.first()).toBeVisible();
  await member.getByLabel(/^Current password/).fill(worker.password);
  worker.password = `${worker.password}-2`;
  await member.getByLabel(/^New password/).fill(worker.password);
  await member.getByRole("button", { name: "Change password" }).click();
  await expect(member.getByText("This device")).toBeVisible();
  await expect(sessions).toHaveCount(0);

  await other.goto("/app/settings/account");
  await expect(other).toHaveURL(/\/login/);
  await member.reload();
  await expectSignedIn(member);
  await other.context().close();
});

test("a forgotten password is replaced through the mail", async ({
  browser,
}) => {
  const since = Date.now() - 1000;
  const page = await newPage(browser);
  await page.goto("/forgot-password");
  await page.getByLabel(/^Email/).fill(worker.email);
  await page.getByRole("button", { name: "Send link" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  await page.goto(await readLink("/reset-password", worker.email, since));
  worker.password = `${worker.password}-3`;
  await page.getByLabel(/^New password/).fill(worker.password);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, worker.email, worker.password);
  await expect(page).toHaveURL(/\/app$/);
  await member.context().close();
  member = page;
});

test("platform staff grant a module, suspend and resume", async ({
  browser,
}) => {
  platform = await newPage(browser);
  const since = Date.now() - 1000;
  await signIn(platform, PLATFORM, DEV_PASSWORD);
  await enterCode(platform, PLATFORM, since);
  await expect(platform).toHaveURL(/\/platform$/);
  await checkPages(platform, "/platform", [
    ...["tenants", "plans", "staff", "audit", "notifications", "account"],
  ]);

  await platform.goto(
    `/platform/tenants?search=${encodeURIComponent(boss.company)}`
  );
  await platform.getByRole("link", { name: boss.company }).click();
  await expect(
    platform.getByRole("heading", { level: 1, name: boss.company })
  ).toBeVisible();
  await expectAccessible(platform);
  await phoneScreenshot(platform, "platform-tenant");

  await platform.getByRole("button", { name: "Grant: Point of sale" }).click();
  await confirm(platform, "Save");
  await expect(row(platform, "Point of sale")).toContainText("Active");
  await owner.goto("/app/settings/company");
  await expect(row(owner, "Point of sale")).toContainText("No end date");

  await platform.getByRole("button", { name: "Suspend" }).click();
  await platform.getByLabel(/^Reason/).fill("End-to-end test");
  await confirm(platform, "Suspend");
  await expect(platform.getByText("This company is suspended")).toBeVisible();
  // The open page of a member finds out with its next request.
  await menu(member).filter({ hasText: "Audit log" }).click();
  await expect(member.getByText("This company is suspended")).toBeVisible();
  await expectAccessible(member);
  await phoneScreenshot(member, "suspended");

  await platform.getByRole("button", { name: "Resume" }).click();
  await confirm(platform, "Resume");
  await member.getByRole("button", { name: "Check again" }).click();
  await expect(member.getByText("This company is suspended")).toHaveCount(0);
});

test("the browser had nothing to complain about", () => {
  expect(problems).toEqual([]);
});
