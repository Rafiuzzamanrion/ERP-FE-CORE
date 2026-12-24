import { act, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SocketProvider } from "@/components/providers/socket-provider";
import { NotificationsBell } from "@/features/notifications/components/notifications-bell";
import { TenantSwitcher } from "@/features/tenants/components/tenant-switcher";
import * as authClient from "@/lib/auth-client";
import { meFixture, sessionFixture } from "@/test/fixtures";
import { renderWithProviders } from "@/test/render";
import { server } from "@/test/server";

import { AppSidebar } from "../app-sidebar";
import { ShellProvider } from "../shell-provider";
import { TenantGate } from "../tenant-gate";
import { ThemeToggle } from "../theme-toggle";
import { Topbar } from "../topbar";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/app/settings/users",
  useRouter: () => router,
}));
vi.mock("@/lib/auth-client", { spy: true });

const socket = vi.hoisted(() => ({
  handlers: new Map<string, (value: unknown) => void>(),
}));
vi.mock("@/lib/socket", () => ({
  openSocket: () => ({
    on: (event: string, handler: (value: unknown) => void) =>
      socket.handlers.set(event, handler),
    off: (event: string) => socket.handlers.delete(event),
  }),
  closeSocket: () => {},
}));

const API = process.env.NEXT_PUBLIC_API_URL;
let unread: number;
const notification = {
  id: "n1",
  tenant_id: "t1",
  type: "user.joined",
  title: "Fatema accepted your invitation",
  body: "",
  data: {},
  read_at: null,
  created_at: "2026-12-22T09:00:00Z",
};

beforeEach(() => {
  unread = 0;
  const ok = (data: object, extra = {}) =>
    HttpResponse.json({ success: true, message: "", data, ...extra });
  server.use(
    http.get(`${API}/auth/me`, () => ok(meFixture())),
    http.get(`${API}/notifications/unread-count`, () => ok({ unread })),
    http.get(`${API}/notifications`, () =>
      ok(unread ? [notification] : [], {
        meta: { page: 1, limit: 10, total: unread, total_pages: 1 },
      })
    ),
    http.post(`${API}/notifications/read-all`, () => {
      unread = 0;
      return ok({});
    })
  );
});

const sidebar = (
  <ShellProvider>
    <AppSidebar area="tenant" />
  </ShellProvider>
);

describe("AppSidebar", () => {
  it("shows only what the person may open, and marks the page", () => {
    renderWithProviders(sidebar, { session: sessionFixture() });
    const menu = screen.getByRole("navigation", { name: "Main navigation" });
    const names = within(menu)
      .getAllByRole("link")
      .map((link) => link.textContent);
    expect(names).toEqual([
      "Dashboard",
      "Users",
      "Notifications",
      "My account",
    ]);
    expect(within(menu).getByRole("link", { name: "Users" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("counts what is unread", async () => {
    unread = 5;
    renderWithProviders(sidebar, { session: sessionFixture() });
    expect(await screen.findByText("5")).toBeInTheDocument();
  });

  it("opens only the modules that the company has", async () => {
    const { user } = renderWithProviders(sidebar, {
      session: sessionFixture({ modules: ["hrm", "crm"] }),
    });
    expect(screen.getByRole("radio", { name: "HRM" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "CRM" }));
    expect(screen.getByRole("radio", { name: "CRM" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "LMS" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  it("has no company and no modules in the platform area", () => {
    renderWithProviders(
      <ShellProvider>
        <AppSidebar area="platform" />
      </ShellProvider>,
      {
        session: sessionFixture({
          platformPermissions: ["platform.tenant.read"],
        }),
      }
    );
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryByRole("button", { name: /company/ })).toBeNull();
  });
});

describe("ShellProvider", () => {
  const widths = (isWide: boolean) =>
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) =>
        ({
          matches: isWide && query.includes("1280px"),
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList
    );
  const state = () =>
    document.querySelector("[data-slot=sidebar]")?.getAttribute("data-state");

  it("is a rail below 1280 px, and does not remember a peek", async () => {
    widths(false);
    document.cookie = "sidebar_wide=; max-age=0";
    const { user } = renderWithProviders(sidebar, {
      session: sessionFixture(),
    });
    expect(state()).toBe("collapsed");
    await user.keyboard("{Control>}b{/Control}");
    expect(state()).toBe("expanded");
    expect(document.cookie).not.toContain("sidebar_wide");
  });

  it("remembers the choice on a wide screen", async () => {
    widths(true);
    const { user } = renderWithProviders(sidebar, {
      session: sessionFixture(),
    });
    expect(state()).toBe("expanded");
    await user.keyboard("{Control>}b{/Control}");
    expect(state()).toBe("collapsed");
    expect(document.cookie).toContain("sidebar_wide=false");
  });
});

describe("ThemeToggle", () => {
  it("offers light, dark and the system's theme", async () => {
    const { user } = renderWithProviders(<ThemeToggle />);
    await user.click(screen.getByRole("radio", { name: "Dark" }));
    expect(
      screen.getByRole("radiogroup", { name: "Colour theme" })
    ).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });
});

describe("TenantSwitcher", () => {
  const other = sessionFixture({ tenantId: "t2" });
  const switcher = (
    <ShellProvider>
      <TenantSwitcher />
    </ShellProvider>
  );

  it("switches and starts again at the dashboard", async () => {
    const change = vi.mocked(authClient.changeSession).mockResolvedValue(other);
    const { user } = renderWithProviders(switcher, {
      session: sessionFixture(),
    });
    await user.click(screen.getByRole("button", { name: /First Company/ }));
    await user.click(
      screen.getByRole("menuitemradio", { name: "Second Company" })
    );
    expect(change).toHaveBeenCalledWith({
      action: "switch-tenant",
      tenantId: "t2",
    });
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/app"));
    expect(
      screen.getByRole("button", { name: /Second Company/ })
    ).toBeInTheDocument();
  });

  it("also names the company when there is only one", async () => {
    const { user } = renderWithProviders(switcher, {
      session: sessionFixture({
        tenants: sessionFixture().tenants.slice(0, 1),
      }),
    });
    await user.click(
      screen.getByRole("button", { name: /^Current company: ?First Company$/ })
    );
    expect(screen.getAllByRole("menuitemradio")).toHaveLength(1);
  });
});

describe("NotificationsBell", () => {
  it("counts a live notification at once", async () => {
    const { user } = renderWithProviders(
      <SocketProvider>
        <NotificationsBell area="tenant" />
      </SocketProvider>,
      { session: sessionFixture() }
    );
    await screen.findByRole("button", { name: /No unread/ });
    await waitFor(() => expect(socket.handlers.has("notification")).toBe(true));
    unread = 1;
    act(() => socket.handlers.get("notification")?.(notification));
    const bell = await screen.findByRole("button", {
      name: /1 unread notification/,
    });
    await user.click(bell);
    expect(await screen.findByText(notification.title)).toBeVisible();
    await user.click(screen.getByRole("button", { name: /Mark all/ }));
    expect(await screen.findByText("You are all caught up")).toBeVisible();
  });
});

describe("Topbar and TenantGate", () => {
  const topbar = (
    <ShellProvider>
      <Topbar area="tenant" />
    </ShellProvider>
  );

  it("signs out from the account menu", async () => {
    const leave = vi.mocked(authClient.leave).mockResolvedValue();
    const { user } = renderWithProviders(sidebar, {
      session: sessionFixture(),
    });
    // The name of the person is visible, so it must be in the name.
    await user.click(
      await screen.findByRole("button", { name: /^Rahim.*Account menu$/ })
    );
    expect(await screen.findAllByText("rahim@example.com")).toHaveLength(2);
    await user.click(screen.getByRole("menuitem", { name: "Sign out" }));
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it("says where the page is", () => {
    renderWithProviders(topbar, { session: sessionFixture() });
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(crumbs).toHaveTextContent("Administration/Users");
  });

  it("finds a page and a theme with Ctrl K", async () => {
    const { user } = renderWithProviders(topbar, { session: sessionFixture() });
    await user.keyboard("{Control>}k{/Control}");
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("option", { name: "Use the dark theme" })
    ).toBeInTheDocument();
    // Only what this person may open.
    expect(within(dialog).queryByRole("option", { name: "Roles" })).toBeNull();
    await user.type(within(dialog).getByRole("combobox"), "users");
    await user.keyboard("{Enter}");
    expect(router.push).toHaveBeenCalledWith("/app/settings/users");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("has no bell without a company, and the page says why", () => {
    const session = sessionFixture({ tenantId: null, tenants: [] });
    renderWithProviders(
      <>
        {topbar}
        <TenantGate>secret</TenantGate>
      </>,
      { session }
    );
    expect(screen.queryByRole("button", { name: /Notifications/ })).toBeNull();
    expect(screen.getByText("You are not in a company yet")).toBeVisible();
    expect(screen.queryByText("secret")).toBeNull();
  });

  it("has the platform's bell in the platform area", async () => {
    server.use(
      http.get(`${API}/platform/notifications/unread-count`, () =>
        HttpResponse.json({ success: true, message: "", data: { unread: 3 } })
      ),
      http.get(`${API}/platform/notifications`, () =>
        HttpResponse.json({
          success: true,
          message: "",
          data: [],
          meta: { page: 1, limit: 10, total: 0, total_pages: 0 },
        })
      )
    );
    const { user } = renderWithProviders(
      <ShellProvider>
        <Topbar area="platform" />
      </ShellProvider>,
      {
        session: sessionFixture({
          tenantId: null,
          tenants: [],
          platformPermissions: ["platform.tenant.read"],
        }),
      }
    );
    await user.click(
      await screen.findByRole("button", { name: /3 unread notifications/ })
    );
    expect(
      screen.getByRole("link", { name: "See all notifications" })
    ).toHaveAttribute("href", "/platform/notifications");
  });

  it("explains a suspended company, and opens it once it is resumed", async () => {
    vi.mocked(authClient.changeSession).mockResolvedValue(sessionFixture());
    const [first] = sessionFixture().tenants;
    const tenants = first ? [{ ...first, suspended: true }] : [];
    const { user } = renderWithProviders(<TenantGate>secret</TenantGate>, {
      session: sessionFixture({ tenants }),
    });
    expect(screen.getByText("This company is suspended")).toBeVisible();
    expect(screen.queryByText("secret")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Check again" }));
    expect(await screen.findByText("secret")).toBeVisible();
  });
});
