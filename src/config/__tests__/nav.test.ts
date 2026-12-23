import { describe, expect, it } from "vitest";

import { filterNav, findNavItem, nav, type NavSection } from "../nav";

const icon = () => null;
const sections: NavSection[] = [
  {
    key: "overview",
    items: [
      { key: "dashboard", href: "/app", icon },
      {
        key: "users",
        href: "/app/settings/users",
        icon,
        permission: "users.user.read",
      },
    ],
  },
  {
    key: "administration",
    items: [
      {
        key: "roles",
        href: "/app/settings/roles",
        icon,
        permission: "rbac.role.read",
        module: "hrm",
      },
    ],
  },
];
const keys = (result: NavSection[]) =>
  result.flatMap((section) => section.items.map((item) => item.key));

describe("filterNav", () => {
  it("shows only what needs no permission to someone without any", () => {
    expect(keys(filterNav(sections, { permissions: [], modules: [] }))).toEqual(
      ["dashboard"]
    );
  });

  it("needs both the permission and the module", () => {
    const permissions = ["rbac.role.read"];
    expect(
      keys(filterNav(sections, { permissions, modules: [] }))
    ).not.toContain("roles");
    expect(
      keys(filterNav(sections, { permissions, modules: ["hrm"] }))
    ).toContain("roles");
  });

  it("drops a section that has nothing left", () => {
    const result = filterNav(sections, { permissions: [], modules: [] });
    expect(result.map((section) => section.key)).toEqual(["overview"]);
  });
});

describe("findNavItem", () => {
  it("prefers the longest match, and covers pages below it", () => {
    expect(findNavItem("/app/settings/users/42")?.key).toBe("users");
    expect(findNavItem("/app")?.key).toBe("dashboard");
  });

  it("does not match half a segment", () => {
    expect(findNavItem("/app/settings/users-archive")?.key).toBe("dashboard");
  });

  it("knows both areas", () => {
    expect(nav.tenant.length).toBeGreaterThan(0);
    expect(findNavItem("/platform/tenants")?.permission).toBe(
      "platform.tenant.read"
    );
  });
});
