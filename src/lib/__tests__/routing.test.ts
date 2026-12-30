import { describe, expect, it } from "vitest";

import { decideRoute, homeOf, safeNext, type Viewer } from "../routing";

const viewer = (extra: Partial<Viewer> = {}): Viewer => ({
  tenantId: "t1",
  platformPermissions: [],
  permissions: {},
  modules: [],
  ...extra,
});
const staff = viewer({
  tenantId: null,
  platformPermissions: ["platform.tenant.read"],
});

describe("decideRoute, a module that the company does not have", () => {
  const permissions = { "hrm.employee.read": "all" } as const;

  it("opens the page, which explains it", () => {
    expect(decideRoute("/app/hrm/employees", viewer())).toBeNull();
    expect(
      decideRoute("/app/hrm/employees/e1", viewer({ permissions }))
    ).toBeNull();
  });

  it("still needs the permission once the company has it", () => {
    const modules = ["hrm"];
    expect(decideRoute("/app/hrm/employees", viewer({ modules }))).toBe("/app");
    expect(
      decideRoute("/app/hrm/employees", viewer({ modules, permissions }))
    ).toBeNull();
  });
});

describe("decideRoute, signed out", () => {
  it.each(["/app", "/app/settings/users", "/platform"])(
    "sends %s to sign in",
    (path) => {
      expect(decideRoute(path, null)).toBe(
        `/login?next=${encodeURIComponent(path)}`
      );
    }
  );

  it.each([
    "/login",
    "/two-factor",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/accept-invite",
    "/dev/ui",
  ])("leaves %s open", (path) => {
    expect(decideRoute(path, null)).toBeNull();
  });

  it("sends the root to sign in", () => {
    expect(decideRoute("/", null)).toBe("/login");
  });
});

describe("decideRoute, signed in", () => {
  it("sends each kind of person to their own area", () => {
    expect(decideRoute("/", staff)).toBe("/platform");
    expect(decideRoute("/login", staff)).toBe("/platform");
    expect(decideRoute("/", viewer())).toBe("/app");
  });

  it("keeps tenant users out of the platform area", () => {
    expect(decideRoute("/platform", viewer())).toBe("/app");
  });

  it("keeps platform staff without a company out of the tenant area", () => {
    expect(decideRoute("/app", staff)).toBe("/platform");
  });

  it("guards a page and the pages below it by permission", () => {
    expect(decideRoute("/app/settings/users/42", viewer())).toBe("/app");
    const allowed = viewer({ permissions: { "users.user.read": "own" } });
    expect(decideRoute("/app/settings/users/42", allowed)).toBeNull();
  });

  it("guards platform pages by platform permission", () => {
    expect(decideRoute("/platform/audit", staff)).toBe("/platform");
    expect(decideRoute("/platform/tenants", staff)).toBeNull();
  });

  it("still opens links from emails", () => {
    expect(decideRoute("/accept-invite", viewer())).toBeNull();
    expect(decideRoute("/reset-password", viewer())).toBeNull();
  });

  it("does not loop for someone without any company", () => {
    const nobody = viewer({ tenantId: null });
    expect(homeOf(nobody)).toBe("/app");
    expect(decideRoute("/app", nobody)).toBeNull();
  });
});

describe("safeNext", () => {
  it("accepts only paths inside the two areas", () => {
    expect(safeNext("/app/settings/users?page=2")).toBe(
      "/app/settings/users?page=2"
    );
    expect(safeNext("/platform")).toBe("/platform");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/application",
    "/app/../login",
    null,
  ])("refuses %j", (value) => {
    expect(safeNext(value)).toBeNull();
  });
});
