import type { Route } from "next";

import { canOpen, findNavItem, isUnder } from "@/config/nav";
import type { Permissions } from "@/types/roles";

/** What routing needs to know about the person who is signed in. */
export interface Viewer {
  tenantId: string | null;
  platformPermissions: string[];
  permissions: Permissions;
  modules: string[];
}

/** Pointless once signed in. */
const SIGN_IN_PATHS = [
  "/login",
  "/two-factor",
  "/register",
  "/forgot-password",
];

const matches = (path: string, parents: string[]) =>
  parents.some((parent) => isUnder(path, parent));

export function homeOf(viewer: Viewer): "/app" | "/platform" {
  return viewer.platformPermissions.length > 0 ? "/platform" : "/app";
}

/** Where to send this request instead, or null to let it through. */
export function decideRoute(
  path: string,
  viewer: Viewer | null
): string | null {
  const isTenantArea = isUnder(path, "/app");
  const isPlatformArea = isUnder(path, "/platform");

  if (!viewer) {
    if (path === "/") return "/login";
    return isTenantArea || isPlatformArea
      ? `/login?next=${encodeURIComponent(path)}`
      : null;
  }

  const home = homeOf(viewer);
  if (path === "/" || matches(path, SIGN_IN_PATHS)) return home;
  if (isPlatformArea && home !== "/platform") return home;
  if (isTenantArea && !viewer.tenantId && home !== "/app") return home;

  const item = findNavItem(path);
  if (!item) return null;
  // The page itself says that the module is not in the plan.
  if (item.module && !viewer.modules.includes(item.module)) return null;
  const allowed = canOpen(item, {
    permissions: isPlatformArea
      ? viewer.platformPermissions
      : Object.keys(viewer.permissions),
    modules: viewer.modules,
  });
  if (allowed) return null;
  return isPlatformArea ? "/platform" : "/app";
}

/** The page to return to after signing in. Refuses anything outside the app. */
export function safeNext(value: string | null | undefined): Route | null {
  if (!value?.startsWith("/")) return null;
  const base = "http://internal.invalid";
  const url = URL.canParse(value, base) ? new URL(value, base) : null;
  if (!url || url.origin !== base) return null;
  return matches(url.pathname, ["/app", "/platform"])
    ? (`${url.pathname}${url.search}` as Route)
    : null;
}
