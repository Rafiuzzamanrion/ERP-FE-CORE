import { screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { mockApi, pageOf } from "@/test/api";
import { sessionFixture } from "@/test/fixtures";
import { setAddress } from "@/test/navigation";
import { renderWithProviders } from "@/test/render";

import { NotificationsScreen } from "../components/notifications-screen";

vi.mock("next/navigation", () => import("@/test/navigation"));

const item = {
  id: "n1",
  tenant_id: "t1",
  type: "user.roles",
  title: "Your roles changed",
  body: "",
  data: {},
  read_at: null,
  created_at: "2026-12-22T09:00:00Z",
};

beforeEach(() => setAddress("/"));

it("marks one or all of them as read", async () => {
  const api = mockApi({
    "GET /notifications": pageOf([item]),
    "GET /notifications/unread-count": { unread: 1 },
    "POST /notifications/n1/read": item,
    "POST /notifications/read-all": null,
  });
  const { user } = renderWithProviders(<NotificationsScreen area="tenant" />, {
    session: sessionFixture(),
  });
  await user.click(await screen.findByRole("button", { name: /Your roles/ }));
  await waitFor(() =>
    expect(api.of("POST /notifications/n1/read")).toHaveLength(1)
  );
  await user.click(screen.getByRole("button", { name: "Mark all as read" }));
  await waitFor(() =>
    expect(api.of("POST /notifications/read-all")).toHaveLength(1)
  );
});

it("keeps the choice for unread ones in the address", async () => {
  const api = mockApi({
    "GET /notifications": pageOf([]),
    "GET /notifications/unread-count": { unread: 0 },
  });
  const { user } = renderWithProviders(<NotificationsScreen area="tenant" />, {
    session: sessionFixture(),
  });
  expect(await screen.findByText("No notifications yet")).toBeVisible();
  await user.click(screen.getByRole("combobox", { name: "Show" }));
  await user.click(screen.getByRole("option", { name: "Unread" }));
  expect(await screen.findByText("You are all caught up")).toBeVisible();
  expect(api.of("GET /notifications").at(-1)?.query).toMatchObject({
    unread_only: "true",
  });
});

it("shows platform staff their own inbox", async () => {
  const api = mockApi({
    "GET /platform/notifications": pageOf([{ ...item, tenant_id: null }]),
    "GET /platform/notifications/unread-count": { unread: 1 },
    "POST /platform/notifications/n1/read": item,
    "POST /platform/notifications/read-all": null,
  });
  const { user } = renderWithProviders(
    <NotificationsScreen area="platform" />,
    { session: sessionFixture({ tenantId: null, tenants: [] }) }
  );
  await user.click(await screen.findByRole("button", { name: /Your roles/ }));
  await waitFor(() =>
    expect(api.of("POST /platform/notifications/n1/read")).toHaveLength(1)
  );
  await user.click(screen.getByRole("button", { name: "Mark all as read" }));
  await waitFor(() =>
    expect(api.of("POST /platform/notifications/read-all")).toHaveLength(1)
  );
});
