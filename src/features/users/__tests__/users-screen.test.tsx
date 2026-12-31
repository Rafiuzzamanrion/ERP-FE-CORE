import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/lib/toast";
import { failure, mockApi, pageOf } from "@/test/api";
import { sessionFixture } from "@/test/fixtures";
import { setAddress } from "@/test/navigation";
import { renderWithProviders } from "@/test/render";

import { UsersScreen } from "../components/users-screen";
import type { Member } from "../types/users.types";

vi.mock("next/navigation", () => import("@/test/navigation"));
vi.mock("@/lib/toast", { spy: true });

const role = (id: string, name: string, extra = {}) => ({
  id,
  name,
  code: id,
  description: "",
  member_count: 1,
  module: null,
  is_system: false,
  requires_two_factor: false,
  permissions: { "users.user.read": "all" },
  ...extra,
});
const roles = [
  role("r-owner", "Owner", { code: "tenant_owner" }),
  role("r-clerk", "Clerk"),
  role("r-boss", "Boss", { permissions: { "audit.log.read": "all" } }),
];
const member = (id: string, name: string, extra = {}): Member => ({
  id,
  user_id: `u-${id}`,
  name,
  email: `${id}@example.com`,
  phone: null,
  avatar_url: null,
  status: "active",
  joined_at: "2026-12-01T09:00:00Z",
  roles: [],
  ...extra,
});
const members = [
  member("m1", "Olivia Owner", { user_id: "u-other", roles: [roles[0]] }),
  member("m2", "Rahim Uddin", { user_id: "u1" }),
  member("m3", "Active Amina", { roles: [roles[1]] }),
  member("m4", "Invited Imran", { status: "invited", joined_at: null }),
  member("m5", "Former Farid", { status: "deactivated" }),
];

const session = sessionFixture({
  permissions: {
    "users.user.read": "all",
    "users.user.invite": "all",
    "users.user.deactivate": "all",
    "rbac.role.read": "all",
    "rbac.role.assign": "all",
  },
});

const setup = (routes = {}, as = session) => {
  const api = mockApi({
    "GET /users": pageOf(members),
    "GET /roles": roles,
    ...routes,
  });
  return { api, ...renderWithProviders(<UsersScreen />, { session: as }) };
};
const rowOf = async (name: string) =>
  within((await screen.findByText(name)).closest("tr") as HTMLTableRowElement);

beforeEach(() => setAddress("/"));

describe("UsersScreen", () => {
  it("asks the API for what the address says", async () => {
    const role_id = "0193f5b0-7c1e-7a50-8000-0123456789ab";
    setAddress(
      `/?search=ami&status=active&role_id=${role_id}&sort=-name&page=2&x=1`
    );
    const { api } = setup();
    await screen.findByText("Active Amina");
    expect(api.of("GET /users")[0]?.query).toEqual({
      ...{ search: "ami", status: "active", role_id },
      ...{ sort: "-name", page: "2", limit: "20" },
    });
  });

  it.each([
    ["Olivia Owner", null],
    ["Rahim Uddin", null],
    ["Active Amina", ["Change roles", "Deactivate"]],
    [
      "Invited Imran",
      ["Change roles", "Send invitation again", "Cancel invitation"],
    ],
    ["Former Farid", ["Change roles", "Reactivate"]],
  ])("offers what fits %s", async (name, expected) => {
    const { user } = setup();
    const row = await rowOf(name);
    if (!expected) {
      expect(row.queryByRole("button", { name: "Actions" })).toBeNull();
      return;
    }
    await user.click(row.getByRole("button", { name: "Actions" }));
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual(expected);
  });

  it("is only a list for somebody who may only look", async () => {
    setup({}, sessionFixture());
    await screen.findByText("Active Amina");
    expect(screen.queryByRole("button", { name: "Actions" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Invite user" })).toBeNull();
  });

  it("invites somebody with a role, never the owner's", async () => {
    const { api, user } = setup({ "POST /users/invite": members[3] });
    await screen.findByText("Active Amina");
    await user.click(screen.getByRole("button", { name: "Invite user" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(
      await dialog.findByRole("checkbox", { name: "Clerk" })
    ).toBeEnabled();
    expect(dialog.getByRole("checkbox", { name: "Boss" })).toBeDisabled();
    expect(dialog.queryByRole("checkbox", { name: "Owner" })).toBeNull();
    await user.type(dialog.getByLabelText(/^Name/), "New Nadia");
    await user.type(dialog.getByLabelText(/^Email/), "nadia@example.com");
    await user.click(dialog.getByRole("checkbox", { name: "Clerk" }));
    await user.click(dialog.getByRole("button", { name: "Send invitation" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.of("POST /users/invite")[0]?.body).toEqual({
      name: "New Nadia",
      email: "nadia@example.com",
      role_ids: ["r-clerk"],
    });
    // The list is loaded again.
    await waitFor(() => expect(api.of("GET /users")).toHaveLength(2));
  });

  it("shows a refused invitation on the field, or above the form", async () => {
    const { user } = setup({ "POST /users/invite": failure("ALREADY_MEMBER") });
    await user.click(
      await screen.findByRole("button", { name: "Invite user" })
    );
    const dialog = within(screen.getByRole("dialog"));
    await user.type(dialog.getByLabelText(/^Name/), "New Nadia");
    await user.type(dialog.getByLabelText(/^Email/), "nadia@example.com");
    const send = dialog.getByRole("button", { name: "Send invitation" });
    await user.click(send);
    await waitFor(() =>
      expect(dialog.getByLabelText(/^Email/)).toHaveAccessibleDescription(
        "This person is already a member."
      )
    );
    mockApi({ "POST /users/invite": failure("USER_LIMIT_REACHED") });
    await user.click(send);
    expect(
      await dialog.findByText("Your plan does not allow more users.")
    ).toBeVisible();
  });

  it("changes roles", async () => {
    const { api, user } = setup({ "PUT /users/m3/roles": null });
    const row = await rowOf("Active Amina");
    await user.click(row.getByRole("button", { name: "Actions" }));
    await user.click(screen.getByRole("menuitem", { name: "Change roles" }));
    const dialog = within(await screen.findByRole("dialog"));
    const clerk = await dialog.findByRole("checkbox", { name: "Clerk" });
    expect(clerk).toBeChecked();
    await user.click(clerk);
    await user.click(dialog.getByRole("button", { name: "Save roles" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.of("PUT /users/m3/roles")[0]?.body).toEqual({ role_ids: [] });
  });

  it.each([
    ["Active Amina", "Deactivate", "POST /users/m3/deactivate"],
    ["Invited Imran", "Cancel invitation", "POST /users/m4/cancel-invite"],
    ["Former Farid", "Reactivate", "POST /users/m5/reactivate"],
  ])("asks before it changes %s: %s", async (name, action, route) => {
    const { api, user } = setup({ [route]: null });
    const row = await rowOf(name);
    await user.click(row.getByRole("button", { name: "Actions" }));
    await user.click(screen.getByRole("menuitem", { name: action }));
    const question = within(await screen.findByRole("alertdialog"));
    expect(api.of(route)).toHaveLength(0);
    await user.click(question.getByRole("button", { name: action }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(api.of(route)).toHaveLength(1);
    expect(toast.success).toHaveBeenCalled();
  });

  it("sends an invitation again, and says when that fails", async () => {
    const { user } = setup({
      "POST /users/m4/resend-invite": failure("RATE_LIMITED", 429),
    });
    const row = await rowOf("Invited Imran");
    await user.click(row.getByRole("button", { name: "Actions" }));
    await user.click(
      screen.getByRole("menuitem", { name: "Send invitation again" })
    );
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Too many attempts. Wait a few minutes and try again."
      )
    );
  });
});
