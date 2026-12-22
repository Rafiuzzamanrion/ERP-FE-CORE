import { expect, test, type Page } from "@playwright/test";

import {
  API,
  DEV_PASSWORD,
  enterCode,
  expectAccessible,
  expectSignedIn,
  guest,
  phoneScreenshot,
  readMail,
  removeGuests,
  signIn,
  signOut,
  watchConsole,
} from "./helpers";

const EMPLOYEE = "employee@dev.example.com";

test.afterAll(removeGuests);

async function inviteEmployee(owner: Page) {
  const session = await owner.request.get("/api/auth/session");
  const { accessToken } = (await session.json()) as { accessToken: string };
  const response = await owner.request.post(`${API}/users/invite`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: { email: EMPLOYEE, name: "Dev Employee", role_ids: [] },
  });
  expect(response.ok(), await response.text()).toBe(true);
}

test("register, invite, live notification, switch company, sign out", async ({
  page: owner,
  browser,
}) => {
  test.setTimeout(150_000);
  const problems = watchConsole(owner);

  await test.step("register a company and sign in with the code", async () => {
    const since = Date.now() - 1000;
    await owner.goto("/register");
    await owner.getByLabel(/^Company name/).fill(guest.company);
    await owner.getByLabel(/^Your name/).fill(guest.name);
    await owner.getByLabel(/^Email/).fill(guest.email);
    await owner.getByLabel(/^Password/).fill(guest.password);
    await owner.getByRole("checkbox").click();
    await owner.getByRole("button", { name: "Create company" }).click();
    await expect(owner).toHaveURL(/\/two-factor$/);
    await phoneScreenshot(owner, "two-factor");
    await enterCode(owner, guest.email, since);
    await expect(owner).toHaveURL(/\/app$/);
    await expect(
      owner.getByRole("heading", { level: 1, name: "Dashboard" })
    ).toBeVisible();
  });

  await test.step("the workspace is accessible and fits a phone", async () => {
    await expectSignedIn(owner);
    await expectAccessible(owner);
    await phoneScreenshot(owner, "app");
    for (const page of ["users", "roles", "audit"]) {
      await owner.goto(`/app/${page}`);
      await expect(owner.getByRole("heading", { level: 1 })).toBeVisible();
      await phoneScreenshot(owner, `app-${page}`);
    }
  });

  const context = await browser.newContext();
  const employee = await context.newPage();

  await test.step("an invitation that is accepted rings the bell", async () => {
    const since = Date.now() - 1000;
    await expect(
      owner.getByRole("button", { name: /No unread notifications/ })
    ).toBeVisible();
    await inviteEmployee(owner);
    const mail = await readMail(EMPLOYEE, since);
    const link = /\/accept-invite#token=[\w.~-]+/.exec(mail)?.[0];
    expect(link).toBeTruthy();
    await employee.goto(link ?? "");
    await employee.getByRole("checkbox").click();
    await employee.getByRole("button", { name: "Join company" }).click();
    await expect(employee).toHaveURL(/\/login$/);

    const bell = owner.getByRole("button", { name: /1 unread notification/ });
    await expect(bell).toBeVisible();
    await bell.click();
    await expect(
      owner
        .getByRole("dialog", { name: "Notifications" })
        .getByText(/accepted your invitation/)
    ).toBeVisible();
    await phoneScreenshot(owner, "notifications");
  });

  await test.step("the employee switches between two companies", async () => {
    await signIn(employee, EMPLOYEE, DEV_PASSWORD);
    await expect(employee).toHaveURL(/\/app$/);
    for (const name of [guest.company, "Dev Company"]) {
      const switcher = employee.getByRole("button", {
        name: /^(Current company|Switch company)/,
      });
      const current = await switcher.textContent();
      if (current?.includes(name)) continue;
      await switcher.click();
      await employee.getByRole("menuitemradio", { name }).click();
      await expect(
        employee.getByRole("button", { name: `Current company: ${name}` })
      ).toBeVisible();
      const session = await employee.request.get("/api/auth/session");
      const body = (await session.json()) as {
        tenantId: string;
        tenants: { id: string; name: string }[];
      };
      const active = body.tenants.find(({ id }) => id === body.tenantId);
      expect(active?.name).toBe(name);
    }
    // The page that the server renders agrees.
    await employee.reload();
    await expect(
      employee.getByRole("button", { name: /^Current company: Dev Company/ })
    ).toBeVisible();
    await expectSignedIn(employee);
    await phoneScreenshot(employee, "tenant-switcher");
  });

  await test.step("no permission, no page", async () => {
    await employee.goto("/platform");
    await expect(employee).toHaveURL(/\/app$/);
    await employee.goto("/app/roles");
    await expect(employee).toHaveURL(/\/app$/);
  });

  await test.step("signing out ends the session", async () => {
    await signOut(employee);
    await employee.goto("/app");
    await expect(employee).toHaveURL(/\/login\?next=%2Fapp$/);
    await owner.keyboard.press("Escape");
    await signOut(owner);
  });

  await context.close();
  expect(problems).toEqual([]);
});

test("an owner signs in with a code", async ({ page }) => {
  const since = Date.now() - 1000;
  await signIn(page, "owner@dev.example.com", DEV_PASSWORD);
  await enterCode(page, "owner@dev.example.com", since);
  await expect(page).toHaveURL(/\/app$/);
  await signOut(page);
});

test("platform staff get their own area", async ({ page }) => {
  const problems = watchConsole(page);
  const email = "platform@dev.example.com";
  const since = Date.now() - 1000;
  await signIn(page, email, DEV_PASSWORD);
  await enterCode(page, email, since);
  await expect(page).toHaveURL(/\/platform$/);
  await expectSignedIn(page);
  await expectAccessible(page);
  await phoneScreenshot(page, "platform");
  for (const name of ["tenants", "audit"]) {
    await page.goto(`/platform/${name}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await phoneScreenshot(page, `platform-${name}`);
  }
  await signOut(page);
  expect(problems).toEqual([]);
});
