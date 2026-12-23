import { act, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SocketProvider } from "@/components/providers/socket-provider";
import { SidebarProvider } from "@/components/ui/sidebar";
import { NotificationsBell } from "@/features/notifications/components/notifications-bell";
import { TenantSwitcher } from "@/features/tenants/components/tenant-switcher";
import * as authClient from "@/lib/auth-client";
import { meFixture, sessionFixture } from "@/test/fixtures";
import { renderWithProviders } from "@/test/render";
import { server } from "@/test/server";

import { AppSidebar } from "../app-sidebar";
import { TenantGate } from "../tenant-gate";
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

describe("AppSidebar", () => {
  it("shows only what the person may open, and marks the page", () => {
    renderWithProviders(
      <SidebarProvider>
        <AppSidebar area="tenant" />
      </SidebarProvider>,
      { session: sessionFixture() }
    );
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
});

describe("TenantSwitcher", () => {
  const other = sessionFixture({ tenantId: "t2" });

  it("switches and starts again at the dashboard", async () => {
    const change = vi.mocked(authClient.changeSession).mockResolvedValue(other);
    const { user } = renderWithProviders(<TenantSwitcher />, {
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

  it("is only a name when there is one company", () => {
    renderWithProviders(<TenantSwitcher />, {
      session: sessionFixture({
        tenants: sessionFixture().tenants.slice(0, 1),
      }),
    });
    expect(screen.getByText("First Company")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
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
    <SidebarProvider>
      <Topbar area="tenant" />
    </SidebarProvider>
  );

  it("signs out from the account menu", async () => {
    const leave = vi.mocked(authClient.leave).mockResolvedValue();
    const { user } = renderWithProviders(topbar, { session: sessionFixture() });
    // The initials are visible, so they must be in the name.
    await user.click(
      await screen.findByRole("button", { name: /^[A-Z]{2} ?Account menu$/ })
    );
    expect(await screen.findByText("rahim@example.com")).toBeVisible();
    await user.click(screen.getByRole("menuitem", { name: "Sign out" }));
    expect(leave).toHaveBeenCalledTimes(1);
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
      <SidebarProvider>
        <Topbar area="platform" />
      </SidebarProvider>,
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
