import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as authClient from "@/lib/auth-client";
import { toast } from "@/lib/toast";
import { failure, mockApi, pageOf } from "@/test/api";
import { sessionFixture } from "@/test/fixtures";
import { setAddress } from "@/test/navigation";
import { renderWithProviders } from "@/test/render";

import { CompanyScreen } from "../components/company-screen";
import { PlansScreen } from "../components/plans-screen";
import { moduleStateOf } from "../components/tenant-badges";
import { TenantDetailScreen } from "../components/tenant-detail-screen";
import { TenantsScreen } from "../components/tenants-screen";
import type { Plan, PlatformTenantDetail } from "../types/tenants.types";

vi.mock("next/navigation", () => import("@/test/navigation"));
vi.mock("@/lib/toast", { spy: true });
vi.mock("@/lib/auth-client", { spy: true });

const tenant: PlatformTenantDetail = {
  id: "t1",
  name: "First Company",
  slug: "first-company",
  status: "active",
  suspended_at: null,
  suspension_reason: null,
  timezone: "Asia/Dhaka",
  currency: "BDT",
  locale: "en",
  logo_url: null,
  created_at: "2026-12-01T09:00:00Z",
  plan: { code: "trial", name: "Trial" },
  subscription: {
    status: "trialing",
    period_start: "2026-12-01T09:00:00Z",
    period_end: "2026-12-15T09:00:00Z",
  },
  modules: [
    { module_code: "hrm", status: "active", valid_until: null },
    {
      module_code: "crm",
      status: "active",
      // The last day is 30 December in Dhaka.
      valid_until: "2098-12-30T18:00:00Z",
    },
    { module_code: "pos", status: "revoked", valid_until: null },
  ],
  member_count: 7,
};
const plans: Plan[] = [
  {
    code: "trial",
    name: "Trial",
    price_minor: null,
    currency: "BDT",
    period_days: 14,
    module_codes: ["hrm"],
    max_users: null,
  },
  {
    code: "standard",
    name: "Standard",
    price_minor: 150_050,
    currency: "BDT",
    period_days: 30,
    module_codes: ["hrm", "crm"],
    max_users: 50,
  },
];
const platform = sessionFixture({
  platformPermissions: [
    "platform.tenant.read",
    "platform.tenant.manage",
    "platform.module.manage",
    "platform.plan.manage",
  ],
});

beforeEach(() => setAddress("/"));

describe("moduleStateOf", () => {
  const now = Date.parse("2026-12-23T00:00:00Z");
  it.each([
    [undefined, "none"],
    [{ status: "revoked", valid_until: null }, "revoked"],
    [{ status: "active", valid_until: null }, "active"],
    [{ status: "active", valid_until: "2026-12-24T00:00:00Z" }, "active"],
    [{ status: "active", valid_until: "2026-12-23T00:00:00Z" }, "expired"],
  ] as const)("%j is %s", (module, state) => {
    expect(
      moduleStateOf(module && { module_code: "hrm", ...module }, now)
    ).toBe(state);
  });
});

describe("CompanyScreen", () => {
  const editor = sessionFixture({
    permissions: {
      "tenants.tenant.read": "all",
      "tenants.tenant.update": "all",
    },
  });

  it("saves the details, and renews the session for the new name", async () => {
    const renew = vi.mocked(authClient.changeSession).mockResolvedValue(editor);
    const api = mockApi({
      "GET /tenants/current": tenant,
      "PATCH /tenants/current": tenant,
    });
    const { user } = renderWithProviders(<CompanyScreen />, {
      session: editor,
    });
    const name = await screen.findByLabelText(/^Company name/);
    await user.clear(name);
    await user.type(name, "Renamed Ltd");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(renew).toHaveBeenCalledTimes(1));
    expect(api.of("PATCH /tenants/current")[0]?.body).toEqual({
      name: "Renamed Ltd",
      timezone: "Asia/Dhaka",
      locale: "en",
    });
    const modules = within(screen.getByRole("table", { name: "Modules" }));
    expect(
      modules.getByRole("row", { name: "Human resources Active No end date" })
    ).toBeVisible();
    expect(modules.queryByText("Point of sale")).toBeNull();
  });

  it("only shows them to somebody who may not change them", async () => {
    mockApi({ "GET /tenants/current": tenant });
    renderWithProviders(<CompanyScreen />, { session: sessionFixture() });
    expect(await screen.findByLabelText(/^Company name/)).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    expect(screen.queryByLabelText("Logo")).toBeNull();
  });
});

describe("TenantsScreen", () => {
  it("lists companies, with the plans as a filter", async () => {
    setAddress("/?plan=trial&status=active&sort=name");
    const api = mockApi({
      "GET /platform/tenants": pageOf([tenant]),
      "GET /platform/plans": plans,
    });
    renderWithProviders(<TenantsScreen />, { session: platform });
    expect(
      await screen.findByRole("link", { name: "First Company" })
    ).toHaveAttribute("href", "/platform/tenants/t1");
    expect(api.of("GET /platform/tenants")[0]?.query).toMatchObject({
      plan: "trial",
      status: "active",
      sort: "name",
    });
  });
});

describe("TenantDetailScreen", () => {
  const setup = async (routes = {}, detail = tenant, session = platform) => {
    const api = mockApi({
      "GET /platform/tenants/t1": detail,
      "GET /platform/plans": plans,
      ...routes,
    });
    const view = renderWithProviders(<TenantDetailScreen tenantId="t1" />, {
      session,
    });
    await screen.findByRole("heading", { level: 1, name: "First Company" });
    return { api, ...view };
  };

  it("suspends with a reason", async () => {
    const route = "POST /platform/tenants/t1/suspend";
    const { api, user } = await setup({ [route]: tenant });
    await user.click(screen.getByRole("button", { name: "Suspend" }));
    const dialog = within(screen.getByRole("dialog"));
    const send = dialog.getByRole("button", { name: "Suspend" });
    await user.type(dialog.getByLabelText(/^Reason/), "no");
    await user.click(send);
    expect(
      await dialog.findByText("Write at least 3 characters")
    ).toBeVisible();
    await user.type(dialog.getByLabelText(/^Reason/), "t paid");
    await user.click(send);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.of(route)[0]?.body).toEqual({ reason: "not paid" });
  });

  it("explains a suspension, and ends it", async () => {
    const route = "POST /platform/tenants/t1/resume";
    const { api, user } = await setup(
      { [route]: tenant },
      {
        ...tenant,
        status: "suspended",
        suspended_at: "2026-12-20T09:00:00Z",
        suspension_reason: "not paid",
      }
    );
    expect(screen.getByRole("alert")).toHaveTextContent("not paid");
    await user.click(screen.getByRole("button", { name: "Resume" }));
    const question = within(await screen.findByRole("alertdialog"));
    await user.click(question.getByRole("button", { name: "Resume" }));
    await waitFor(() => expect(api.of(route)).toHaveLength(1));
  });

  it("changes the plan to another one", async () => {
    const route = "PUT /platform/tenants/t1/plan";
    const { api, user } = await setup({ [route]: tenant });
    await user.click(screen.getByRole("button", { name: "Change plan" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.click(dialog.getByRole("combobox", { name: /^Plan/ }));
    expect(screen.queryByRole("option", { name: "Trial" })).toBeNull();
    await user.click(await screen.findByRole("option", { name: "Standard" }));
    await user.click(dialog.getByRole("button", { name: "Change plan" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.of(route)[0]?.body).toEqual({ plan_code: "standard" });
  });

  it("grants a module without an end, and keeps the end of another", async () => {
    const lms = "PUT /platform/tenants/t1/modules/lms";
    const crm = "PUT /platform/tenants/t1/modules/crm";
    const { api, user } = await setup({ [lms]: null, [crm]: null });
    await user.click(screen.getByRole("button", { name: "Grant: Learning" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.of(lms)[0]?.body).toEqual({ valid_until: null });

    await user.click(
      screen.getByRole("button", {
        name: "Change end date: Customer relations",
      })
    );
    expect(
      screen.getByRole("combobox", { name: "Last day" })
    ).toHaveTextContent("30 Dec 2098");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(api.of(crm)[0]?.body).toEqual({
        valid_until: "2098-12-30T18:00:00.000Z",
      })
    );
  });

  it("revokes a module after a question", async () => {
    const route = "DELETE /platform/tenants/t1/modules/hrm";
    const { user } = await setup({ [route]: failure("FORBIDDEN", 403) });
    await user.click(
      screen.getByRole("button", { name: "Revoke: Human resources" })
    );
    const question = within(await screen.findByRole("alertdialog"));
    await user.click(question.getByRole("button", { name: "Revoke" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "You do not have permission to do this."
      )
    );
  });

  it("has no actions for support", async () => {
    await setup(
      {},
      tenant,
      sessionFixture({ platformPermissions: ["platform.tenant.read"] })
    );
    expect(screen.queryAllByRole("button")).toEqual([]);
  });

  it("says when the company does not exist", async () => {
    mockApi({
      "GET /platform/tenants/gone": failure("TENANT_NOT_FOUND", 404),
    });
    renderWithProviders(<TenantDetailScreen tenantId="gone" />, {
      session: platform,
    });
    expect(
      await screen.findByText("This company does not exist")
    ).toBeVisible();
  });
});

describe("PlansScreen", () => {
  it("edits a plan, with an empty price and limit as none", async () => {
    const api = mockApi({
      "GET /platform/plans": plans,
      "PATCH /platform/plans/standard": plans[1],
    });
    const { user } = renderWithProviders(<PlansScreen />, {
      session: platform,
    });
    const row = (await screen.findByText("Standard")).closest("tr");
    await user.click(
      within(row as HTMLElement).getByRole("button", { name: "Actions" })
    );
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    const dialog = within(await screen.findByRole("dialog"));
    const price = dialog.getByLabelText("Price (BDT)");
    expect(price).toHaveValue("1500.50");
    const period = dialog.getByLabelText(/^Period/);
    await user.clear(period);
    await user.type(period, "9999");
    await user.clear(price);
    await user.type(price, "12.345");
    await user.clear(dialog.getByLabelText("Most users"));
    await user.click(dialog.getByRole("checkbox", { name: "Learning" }));
    const save = dialog.getByRole("button", { name: "Save plan" });
    await user.click(save);
    expect(await dialog.findByText("This number is not allowed")).toBeVisible();
    expect(dialog.getByText(/^Enter an amount/)).toBeVisible();
    expect(api.of("PATCH /platform/plans/standard")).toHaveLength(0);

    await user.clear(price);
    await user.clear(period);
    await user.type(period, "31");
    await user.click(save);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.of("PATCH /platform/plans/standard")[0]?.body).toEqual({
      name: "Standard",
      price_minor: null,
      period_days: 31,
      max_users: null,
      module_codes: ["hrm", "crm", "lms"],
    });
  });

  it("is only a list for support", async () => {
    mockApi({ "GET /platform/plans": plans });
    renderWithProviders(<PlansScreen />, { session: sessionFixture() });
    expect(await screen.findByText("Standard")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Actions" })).toBeNull();
  });
});
