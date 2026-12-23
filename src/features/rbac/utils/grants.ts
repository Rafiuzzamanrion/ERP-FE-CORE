import type { Permissions, Scope } from "@/types/roles";

import type { RoleSummary } from "../types/rbac.types";

const RANK: Record<Scope, number> = { own: 0, team: 1, all: 2 };

/** Whether `held` includes all of `wanted`. Nobody can give more than they have. */
export function covers(held: Permissions, wanted: Permissions): boolean {
  return Object.entries(wanted).every(([code, scope]) => {
    const own = held[code];
    return own !== undefined && RANK[own] >= RANK[scope];
  });
}

const OWNER_ROLE = "tenant_owner";

/** The owner is protected (ADR-020), so this role is not one to hand out. */
export const isOwnerRole = (role: RoleSummary) => role.code === OWNER_ROLE;
