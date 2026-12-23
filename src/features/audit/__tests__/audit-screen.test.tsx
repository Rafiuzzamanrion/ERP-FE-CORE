import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/lib/toast";
import * as saveFile from "@/lib/save-file";
import { failure, mockApi, pageOf } from "@/test/api";
import { sessionFixture } from "@/test/fixtures";
import { setAddress } from "@/test/navigation";
import { renderWithProviders } from "@/test/render";

import { AuditScreen } from "../components/audit-screen";
import type { AuditLog } from "../types/audit.types";

vi.mock("next/navigation", () => import("@/test/navigation"));
vi.mock("@/lib/toast", { spy: true });
vi.mock("@/lib/save-file", () => ({ saveFile: vi.fn() }));

const log = (extra: Partial<AuditLog>): AuditLog => ({
  id: "a1",
  tenant_id: "t9",
  tenant_name: null,
  actor_id: "u1",
  actor_name: "Rahim Uddin",
  actor_email: "rahim@example.com",
  entity_name: null,
  entity_email: null,
  action: "users.user.set_roles",
  entity_type: "user",
  entity_id: "m1",
  changes: { roles: { before: ["clerk"], after: ["clerk", "boss"] } },
  ip: "203.0.113.9",
  request_id: "req-1",
  created_at: "2026-12-22T20:30:00Z",
  ...extra,
});
const logs = pageOf([
  log({}),
  log({
    id: "a2",
    actor_name: null,
    actor_email: null,
    action: "stock.item.count",
    changes: {},
  }),
]);
const session = sessionFixture({
  permissions: { "audit.log.read": "all", "audit.log.export": "all" },
  platformPermissions: ["platform.audit.read"],
});

beforeEach(() => setAddress("/"));

describe("AuditScreen", () => {
  it("turns the chosen days into moments of the viewer's time zone", async () => {
    setAddress(
      "/?action=users.user.set_roles&from=2026-12-01&to=2026-12-22&sort=created_at"
    );
    const api = mockApi({ "GET /audit-logs": logs });
    renderWithProviders(<AuditScreen area="tenant" />, { session });
    // In the table, and as the chosen filter.
    expect(
      await screen.findByRole("cell", { name: "Roles of a user changed" })
    ).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Action" })).toHaveTextContent(
      "Roles of a user changed"
    );
    expect(api.of("GET /audit-logs")[0]?.query).toEqual({
      action: "users.user.set_roles",
      created_from: "2026-11-30T18:00:00.000Z",
      created_to: "2026-12-22T18:00:00.000Z",
      sort: "created_at",
      page: "1",
      limit: "20",
    });
  });

  it("shows what changed, and falls back to the code of a new action", async () => {
    mockApi({ "GET /audit-logs": logs });
    const { user } = renderWithProviders(<AuditScreen area="tenant" />, {
      session,
    });
    expect(await screen.findByText("stock.item.count")).toBeVisible();
    expect(screen.getByText("System")).toBeVisible();
    const [first] = screen.getAllByRole("button", { name: "Actions" });
    await user.click(first as HTMLElement);
    await user.click(screen.getByRole("menuitem", { name: "Show details" }));
    const sheet = within(await screen.findByRole("dialog"));
    expect(
      sheet.getByRole("row", { name: "Roles clerk clerk, boss" })
    ).toBeVisible();
    expect(sheet.getByText("203.0.113.9")).toBeVisible();
    expect(sheet.queryByRole("link", { name: "Open company" })).toBeNull();
  });

  it("filters all sign-in events at once", async () => {
    const api = mockApi({ "GET /audit-logs": logs });
    const { user } = renderWithProviders(<AuditScreen area="tenant" />, {
      session,
    });
    await screen.findByText("stock.item.count");
    await user.click(screen.getByRole("combobox", { name: "Action" }));
    expect(
      screen.getByRole("option", { name: "Sign-in failed" })
    ).toBeVisible();
    await user.click(
      screen.getByRole("option", { name: "All sign-in events" })
    );
    await waitFor(() =>
      expect(api.of("GET /audit-logs").at(-1)?.query.action).toBe("auth.")
    );
  });

  it("names the account of a failed sign-in, but nobody as the actor", async () => {
    mockApi({
      "GET /audit-logs": pageOf([
        log({
          actor_id: null,
          actor_name: null,
          actor_email: null,
          entity_name: "Karim Ali",
          entity_email: "karim@example.com",
          action: "auth.login.failure",
          changes: { reason: { before: null, after: "wrong_password" } },
        }),
      ]),
    });
    const { user } = renderWithProviders(<AuditScreen area="tenant" />, {
      session,
    });
    const cell = await screen.findByRole("cell", { name: /karim@example.com/ });
    expect(cell).toBeVisible();
    expect(screen.getByRole("cell", { name: "Not signed in" })).toBeVisible();
    expect(screen.queryByText("System")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Actions" }));
    await user.click(screen.getByRole("menuitem", { name: "Show details" }));
    const sheet = within(await screen.findByRole("dialog"));
    expect(
      sheet.getByRole("row", { name: "Reason – Wrong password" })
    ).toBeVisible();
    expect(sheet.getByText(/Karim Ali/)).toBeVisible();
  });

  it("saves the export with the same filters", async () => {
    setAddress("/?search=rahim&page=3");
    const api = mockApi({
      "GET /audit-logs": logs,
      "GET /audit-logs/export": new Response("excel"),
    });
    const { user } = renderWithProviders(<AuditScreen area="tenant" />, {
      session,
    });
    await user.click(screen.getByRole("button", { name: "Export to Excel" }));
    await waitFor(() =>
      expect(saveFile.saveFile).toHaveBeenCalledWith(
        expect.anything(),
        expect.stringMatching(/^audit-log-\d{4}-\d\d-\d\d\.xlsx$/)
      )
    );
    expect(api.of("GET /audit-logs/export")[0]?.query).toEqual({
      search: "rahim",
    });
  });

  it("says when the export is refused", async () => {
    mockApi({
      "GET /audit-logs": logs,
      "GET /audit-logs/export": failure("EXPORT_TOO_LARGE", 400),
    });
    const { user } = renderWithProviders(<AuditScreen area="tenant" />, {
      session,
    });
    await user.click(screen.getByRole("button", { name: "Export to Excel" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringMatching(/too many entries/)
      )
    );
  });

  it("reads every company's log in the platform area", async () => {
    mockApi({
      "GET /platform/audit-logs": pageOf([
        log({ tenant_name: "First Company" }),
        log({ id: "a2", action: "stock.item.count", tenant_id: null }),
      ]),
    });
    const { user } = renderWithProviders(<AuditScreen area="platform" />, {
      session,
    });
    await screen.findByText("stock.item.count");
    expect(screen.getByRole("cell", { name: "First Company" })).toBeVisible();
    // This person may read that log, but not export it.
    expect(
      screen.queryByRole("button", { name: "Export to Excel" })
    ).toBeNull();
    const [first] = screen.getAllByRole("button", { name: "Actions" });
    await user.click(first as HTMLElement);
    await user.click(screen.getByRole("menuitem", { name: "Show details" }));
    expect(
      await screen.findByRole("link", { name: "Open company" })
    ).toHaveAttribute("href", "/platform/tenants/t9");
  });
});
