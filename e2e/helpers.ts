import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

const MAILPIT = "http://127.0.0.1:8035/api/v1";
export const API = "http://127.0.0.1:8010/api/v1";

/** From the backend's own seed, so that it is written down in one place. */
export const DEV_PASSWORD = (() => {
  const seed = readFileSync("../ERP-BE-CORE/app/seeds/dev_accounts.py", "utf8");
  const match = /^DEV_PASSWORD = "([^"]+)"/m.exec(seed);
  if (!match?.[1]) throw new Error("DEV_PASSWORD not found in the seed");
  return match[1];
})();

/** What this run creates. The clean-up knows it by "E2E " and "e2e-". */
const run = Date.now().toString(36);
export interface Guest {
  company: string;
  name: string;
  email: string;
  password: string;
}
export const newGuest = (key: string, name = "E2E Owner"): Guest => ({
  company: `E2E ${key} ${run}`,
  name,
  email: `e2e-${key}-${run}@example.com`,
  password: `e2e-password-${key}-${run}`,
});

interface Mail {
  ID: string;
  Created: string;
}

async function search(query: string): Promise<Mail[]> {
  const response = await fetch(
    `${MAILPIT}/search?query=${encodeURIComponent(query)}`
  );
  return ((await response.json()) as { messages: Mail[] }).messages;
}

/** The text of the newest mail to this address that came after `since`. */
export async function readMail(to: string, since: number): Promise<string> {
  let text = "";
  await expect(async () => {
    const [mail] = await search(`to:"${to}"`);
    if (!mail || Date.parse(mail.Created) < since) throw new Error("No mail");
    const response = await fetch(`${MAILPIT}/message/${mail.ID}`);
    text = ((await response.json()) as { Text: string }).Text;
  }).toPass({ timeout: 20_000 });
  return text;
}

export async function enterCode(page: Page, email: string, since: number) {
  await expect(page).toHaveURL(/\/two-factor$/);
  const code = /\b\d{6}\b/.exec(await readMail(email, since))?.[0];
  if (!code) throw new Error("The mail has no code");
  // Entering the last digit sends the form.
  await page.getByLabel(/6-digit code/).pressSequentially(code);
}

export async function signIn(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel(/^Email or phone/).fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

export async function signOut(page: Page) {
  await page.getByRole("button", { name: /Account menu$/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

/** Fills in the form. The code from the mail is still needed after it. */
export async function register(page: Page, guest: Guest) {
  await page.goto("/register");
  await page.getByLabel(/^Company name/).fill(guest.company);
  await page.getByLabel(/^Your name/).fill(guest.name);
  await page.getByLabel(/^Email/).fill(guest.email);
  await page.getByLabel(/^Password/).fill(guest.password);
  await page.getByRole("checkbox").click();
  await page.getByRole("button", { name: "Create company" }).click();
  await expect(page).toHaveURL(/\/two-factor$/);
}

/** The path of the link in the newest mail, such as "/accept-invite#token=…". */
export async function readLink(path: string, to: string, since: number) {
  const mail = await readMail(to, since);
  const link = new RegExp(`${path}#token=[\\w.~-]+`).exec(mail)?.[0];
  if (!link) throw new Error(`The mail has no link to ${path}`);
  return link;
}

/** The name arrives with the profile. A check before that would miss part of the page. */
export async function expectSignedIn(page: Page) {
  await expect(
    page.getByRole("button", { name: /@.*Account menu$/ })
  ).toBeVisible();
}

export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.map(({ id, nodes }) => ({ id, at: nodes.map((n) => n.html) }))
  ).toEqual([]);
}

const PHONE = { width: 390, height: 844 };

/** A phone screenshot in both themes. Fails when the page is wider than the phone. */
export async function phoneScreenshot(page: Page, name: string) {
  const before = page.viewportSize();
  await page.setViewportSize(PHONE);
  await page.waitForTimeout(400);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  for (const theme of ["light", "dark"] as const) {
    // The accounts of the tests follow the system's theme.
    await page.emulateMedia({ colorScheme: theme });
    await page.waitForTimeout(200);
    await page.screenshot({
      path: `e2e/screenshots/${name}-${theme}.png`,
      fullPage: true,
    });
  }
  await page.emulateMedia({ colorScheme: null });
  expect(width, `${name} scrolls sideways`).toBeLessThanOrEqual(PHONE.width);
  if (before) await page.setViewportSize(before);
}

/** Collects what goes wrong in the browser. */
export function watchConsole(page: Page): string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) {
      problems.push(message.text());
    }
  });
  page.on("pageerror", (error) => problems.push(error.message));
  return problems;
}

/** The container's name keeps this away from any other database. */
function runSql(sql: string) {
  execFileSync("docker", [
    ...["exec", "erp-dev-postgres-1", "psql", "-U", "postgres", "-d", "erp"],
    ...["-v", "ON_ERROR_STOP=1", "-qc", sql],
  ]);
}

/** What refers to other rows comes first. */
const HRM_TABLES = [
  "approval_delegations",
  "approval_requests",
  "approval_workflows",
  "approval_settings",
  "employee_imports",
  "hrm_lifecycle_reminders",
  "hrm_lifecycle_actions",
  "employee_document_reminders",
  "employee_documents",
  "hrm_document_types",
  "employee_emergency_contacts",
  "employee_job_history",
  "departments",
  "employees",
  "hrm_custom_fields",
  "hrm_settings",
  "designations",
  "grades",
  "cost_centres",
  "branches",
  "legal_entities",
];

/**
 * Removes what the HRM tests add to the dev company: the employees called "E2E …" and
 * the departments called "E2E …", with all that belongs to them. The API keeps an
 * employee who has documents, as it should.
 */
export function removeHrmGuests() {
  runSql(`
    begin;
    create temp table e on commit drop as
      select id from employees where first_name = 'E2E';
    create temp table r on commit drop as
      select id from approval_requests where subject_id in (
        select id from hrm_lifecycle_actions
        where employee_id in (select id from e));
    delete from notifications
      where data->>'request_id' in (select id::text from r);
    delete from approval_requests where id in (select id from r);
    delete from approval_delegations where reason like 'E2E %';
    delete from employee_imports where file_name like 'e2e-%';
    delete from hrm_lifecycle_actions where employee_id in (select id from e);
    delete from employee_document_reminders where document_id in (
      select id from employee_documents where employee_id in (select id from e));
    delete from employee_documents where employee_id in (select id from e);
    delete from employee_emergency_contacts where employee_id in (select id from e);
    delete from employee_job_history where employee_id in (select id from e);
    delete from employees where id in (select id from e);
    delete from departments where name like 'E2E %';
    commit;`);
}

/**
 * Removes the guests of this run, and of earlier runs that were interrupted, with their
 * companies. The API has no way to delete a company.
 */
export async function removeGuests() {
  // Set by global-setup.ts.
  const startedAt = new Date(process.env.E2E_STARTED_AT!).toISOString();
  const sql = `
    begin;
    create temp table t on commit drop as
      select t.id from tenants t where t.name like 'E2E %' and exists (
        select 1 from memberships m join users u on u.id = m.user_id
        where m.tenant_id = t.id and u.email like 'e2e-%@example.com');
    create temp table u on commit drop as
      select id from users where email like 'e2e-%@example.com';
    ${HRM_TABLES.map(
      (table) => `delete from ${table} where tenant_id in (select id from t);`
    ).join("\n    ")}
    delete from notifications where tenant_id in (select id from t);
    delete from membership_roles where tenant_id in (select id from t);
    delete from memberships where tenant_id in (select id from t);
    delete from role_permissions where tenant_id in (select id from t);
    delete from roles where tenant_id in (select id from t);
    delete from tenant_modules where tenant_id in (select id from t);
    delete from subscriptions where tenant_id in (select id from t);
    delete from platform_audit_logs where tenant_id in (select id from t)
      or entity_id in (select id from u);
    -- Sign-ins of the dev accounts, and wrong ones, since this run began.
    delete from audit_logs
      where action like 'auth.%' and created_at >= '${startedAt}';
    delete from platform_audit_logs
      where action like 'auth.%' and created_at >= '${startedAt}';
    delete from audit_logs where tenant_id in (select id from t)
      or actor_id in (select id from u);
    delete from tenants where id in (select id from t);
    delete from users where id in (select id from u);
    commit;`;
  runSql(sql);
  await fetch(`${MAILPIT}/search?query=${encodeURIComponent("to:e2e-")}`, {
    method: "DELETE",
  });
}
