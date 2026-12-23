import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { toast } from "@/lib/toast";
import { failure, mockApi, pageOf } from "@/test/api";
import { sessionFixture } from "@/test/fixtures";
import { router, setAddress } from "@/test/navigation";
import { renderWithProviders } from "@/test/render";

import { RoleEditor } from "../components/role-editor";
import { RolesScreen } from "../components/roles-screen";
import { StaffScreen } from "../components/staff-screen";
import type { PermissionInfo, Role } from "../types/rbac.types";
import { covers } from "../utils/grants";

vi.mock("next/navigation", () => import("@/test/navigation"));
vi.mock("@/lib/toast", { spy: true });

const role = (extra: Partial<Role>): Role => ({
  id: "r1",
  code: "clerk",
  name: "Clerk",
  description: "",
  member_count: 0,
  module: null,
  is_system: false,
  requires_two_factor: false,
  permissions: { "users.user.read": "own" },
  ...extra,
});
const system = role({
  id: "r-admin",
  name: "Administrator",
  is_system: true,
  permissions: { "users.user.read": "all", "audit.log.read": "all" },
});
const used = role({ id: "r-used", name: "Used", member_count: 2 });
const permissions: PermissionInfo[] = [
  {
    code: "users.user.read",
    module: "users",
    description: "See users",
    scopes: ["own", "team", "all"],
    owner_only: false,
  },
  {
    code: "users.user.invite",
    module: "users",
    description: "Invite users",
    scopes: ["all"],
    owner_only: false,
  },
  {
    code: "audit.log.read",
    module: "audit",
    description: "See the log",
    scopes: ["all"],
    owner_only: false,
  },
  {
    code: "stock.item.read",
    module: "stock",
    description: "See the stock",
    scopes: ["all"],
    owner_only: false,
  },
  {
    code: "tenants.tenant.manage",
    module: "tenants",
    description: "Manage the company",
    scopes: ["all"],
    owner_only: true,
  },
];
const session = sessionFixture({
  permissions: {
    "rbac.role.read": "all",
    "rbac.role.manage": "all",
    "users.user.read": "team",
    "users.user.invite": "all",
    "stock.item.read": "all",
  },
});
const routes = {
  "GET /roles": [system, role({}), used],
  "GET /permissions": permissions,
};

beforeEach(() => setAddress("/"));

describe("covers", () => {
  it("compares the reach, not only the code", () => {
    expect(covers({ a: "team" }, { a: "own" })).toBe(true);
    expect(covers({ a: "team" }, { a: "all" })).toBe(false);
    expect(covers({}, { a: "own" })).toBe(false);
    expect(covers({}, {})).toBe(true);
  });
});

describe("RolesScreen", () => {
  const open = async (name: string, extra = {}) => {
    const api = mockApi({ ...routes, ...extra });
    const view = renderWithProviders(<RolesScreen />, { session });
    const row = (await screen.findByRole("link", { name })).closest("tr");
    await view.user.click(
      within(row as HTMLElement).getByRole("button", { name: "Actions" })
    );
    return { api, ...view };
  };

  it("lets a system role only be viewed and duplicated", async () => {
    const { user } = await open("Administrator");
    const items = screen.getAllByRole("menuitem").map((i) => i.textContent);
    expect(items).toEqual(["View", "Duplicate"]);
    await user.click(screen.getByRole("menuitem", { name: "Duplicate" }));
    expect(router.push).toHaveBeenCalledWith(
      "/app/settings/roles/new?from=r-admin"
    );
  });

  it("does not delete a role that people have, and says why", async () => {
    const { user } = await open("Used");
    await user.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(toast.error).toHaveBeenCalledWith(
      "2 people have the role Used. Give them another role first."
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("deletes an unused role after a question", async () => {
    const { api, user } = await open("Clerk", { "DELETE /roles/r1": null });
    await user.click(screen.getByRole("menuitem", { name: "Delete" }));
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() => expect(api.of("DELETE /roles/r1")).toHaveLength(1));
  });
});

describe("RoleEditor", () => {
  it("creates a role from the matrix, within what the person has", async () => {
    const api = mockApi({ ...routes, "POST /roles": role({}) });
    const { user } = renderWithProviders(<RoleEditor />, { session });
    await user.type(await screen.findByLabelText(/^Name/), "Helper");
    // Text of our own, and the API's for a module that has none yet.
    const see = screen.getByRole("checkbox", { name: "See users" });
    expect(
      screen.getByRole("checkbox", { name: "See the stock" })
    ).toBeEnabled();
    expect(
      screen.getByRole("checkbox", { name: "See the audit log" })
    ).toBeDisabled();
    await user.click(see);
    const reach = screen.getByRole("combobox", { name: "How far: See users" });
    expect(reach).toHaveTextContent("Their team");
    await user.click(reach);
    expect(screen.getByRole("option", { name: "Everyone" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    await user.click(screen.getByRole("option", { name: "Only their own" }));
    await user.click(screen.getByRole("checkbox", { name: "Invite users" }));
    await user.click(screen.getByRole("checkbox", { name: "Invite users" }));
    await user.click(screen.getByRole("button", { name: "Create role" }));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/app/settings/roles")
    );
    expect(api.of("POST /roles")[0]?.body).toEqual({
      name: "Helper",
      description: "",
      requires_two_factor: false,
      permissions: { "users.user.read": "own" },
    });
  });

  it("copies only the permissions that the person can give", async () => {
    mockApi(routes);
    const { user } = renderWithProviders(<RoleEditor copyOf="r-used" />, {
      session,
    });
    expect(await screen.findByLabelText(/^Name/)).toHaveValue("Copy of Used");
    expect(screen.getByRole("checkbox", { name: "See users" })).toBeChecked();
    expect(user).toBeDefined();
  });

  it("leaves out of a copy what the person does not have", async () => {
    mockApi(routes);
    renderWithProviders(<RoleEditor copyOf="r-admin" />, { session });
    expect(
      await screen.findByRole("checkbox", { name: "See the audit log" })
    ).not.toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: "See users" })
    ).not.toBeChecked();
  });

  describe("a permission that only the owner has", () => {
    const owner = sessionFixture({
      permissions: { ...session.permissions, "tenants.tenant.manage": "all" },
    });
    const old = role({
      id: "r-old",
      name: "Old",
      permissions: { "tenants.tenant.manage": "all" },
    });
    const name = "Manage the company and its subscription";
    const open = (props: { roleId?: string; copyOf?: string }) => {
      mockApi({ ...routes, "GET /roles": [old] });
      return renderWithProviders(<RoleEditor {...props} />, { session: owner });
    };

    it("is locked and says why, even for the owner", async () => {
      open({});
      const box = await screen.findByRole("checkbox", { name });
      expect(box).toBeDisabled();
      expect(box).toHaveAccessibleDescription(/Only the Owner role/);
      expect(
        screen.getByRole("checkbox", { name: "See the stock" })
      ).not.toHaveAccessibleDescription();
    });

    it("is left out of a copy", async () => {
      open({ copyOf: "r-old" });
      expect(await screen.findByRole("checkbox", { name })).not.toBeChecked();
    });

    it("can be taken from an old role, but not given back", async () => {
      const { user } = open({ roleId: "r-old" });
      const box = await screen.findByRole("checkbox", { name });
      expect(box).toBeChecked();
      await user.click(box);
      expect(box).not.toBeChecked();
      expect(box).toBeDisabled();
    });
  });

  it("shows a taken name on its field", async () => {
    const api = mockApi({
      ...routes,
      "PATCH /roles/r1": failure("ROLE_NAME_TAKEN"),
    });
    const { user } = renderWithProviders(<RoleEditor roleId="r1" />, {
      session,
    });
    await user.click(await screen.findByRole("button", { name: "Save role" }));
    await waitFor(() =>
      expect(screen.getByLabelText(/^Name/)).toHaveAccessibleDescription(
        "A role with this name already exists."
      )
    );
    expect(api.of("PATCH /roles/r1")).toHaveLength(1);
  });

  it("shows a system role without a way to change it", async () => {
    mockApi(routes);
    renderWithProviders(<RoleEditor roleId="r-admin" />, { session });
    expect(await screen.findByLabelText(/^Name/)).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: "See users" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save role" })).toBeNull();
    expect(screen.getByRole("link", { name: "Duplicate" })).toHaveAttribute(
      "href",
      "/app/settings/roles/new?from=r-admin"
    );
  });

  it("explains a role that is gone, and one that may not be created", async () => {
    mockApi(routes);
    const { unmount } = renderWithProviders(<RoleEditor roleId="gone" />, {
      session,
    });
    expect(await screen.findByText("This role does not exist")).toBeVisible();
    unmount();
    renderWithProviders(<RoleEditor />, { session: sessionFixture() });
    expect(await screen.findByText("You cannot create roles")).toBeVisible();
  });
});

describe("StaffScreen", () => {
  const staff = pageOf([
    {
      id: "u1",
      user_id: "u1",
      name: "Me Myself",
      email: "me@example.com",
      role: "platform_owner",
    },
    {
      id: "u2",
      user_id: "u2",
      name: "Sabina Staff",
      email: "s@example.com",
      role: "platform_support",
    },
  ]);
  const platform = sessionFixture({
    platformPermissions: ["platform.staff.manage"],
  });

  it("adds somebody who has an account", async () => {
    const api = mockApi({
      "GET /platform/staff": staff,
      "PUT /platform/staff": failure("USER_NOT_FOUND", 404),
    });
    const { user } = renderWithProviders(<StaffScreen />, {
      session: platform,
    });
    await user.click(screen.getByRole("button", { name: "Add platform user" }));
    const dialog = within(screen.getByRole("dialog"));
    await user.type(dialog.getByLabelText(/^Email/), "x@example.com");
    await user.click(dialog.getByRole("button", { name: "Add" }));
    await waitFor(() =>
      expect(dialog.getByLabelText(/^Email/)).toHaveAccessibleDescription(
        "User not found."
      )
    );
    expect(api.of("PUT /platform/staff")[0]?.body).toEqual({
      email: "x@example.com",
      role: "platform_support",
    });
  });

  it("removes others, never the person themselves", async () => {
    const api = mockApi({
      "GET /platform/staff": staff,
      "DELETE /platform/staff/u2": null,
    });
    const { user } = renderWithProviders(<StaffScreen />, {
      session: platform,
    });
    await screen.findByText("Sabina Staff");
    await user.click(screen.getByRole("button", { name: "Actions" }));
    await user.click(
      screen.getByRole("menuitem", { name: "Remove from the platform" })
    );
    const question = within(await screen.findByRole("alertdialog"));
    await user.click(question.getByRole("button", { name: /^Remove/ }));
    await waitFor(() =>
      expect(api.of("DELETE /platform/staff/u2")).toHaveLength(1)
    );
  });
});
