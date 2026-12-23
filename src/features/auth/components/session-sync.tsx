"use client";

import { useEffect, useEffectEvent } from "react";

import {
  useSession,
  useSessionStore,
} from "@/components/providers/session-provider";
import type { AppSession } from "@/lib/auth-client";

import { useGetMeQuery } from "../auth.api";
import type { Me } from "../types/auth.types";

type Access = Pick<
  AppSession,
  "permissions" | "platformPermissions" | "modules" | "tenants"
>;

/** The same text for the same rights, whatever their order. */
const fingerprint = (access: Access) =>
  JSON.stringify([
    Object.entries(access.permissions).map(String).sort(),
    [...access.platformPermissions].sort(),
    [...access.modules].sort(),
    access.tenants.map((t) => `${t.id} ${t.name} ${t.suspended}`).sort(),
  ]);

/**
 * The menu and the page guards read the session, which is renewed every few minutes. The
 * profile is loaded with every page, so a new role or module shows up at the next one.
 */
export function SessionSync() {
  const session = useSession();
  const store = useSessionStore();
  const { data: me } = useGetMeQuery();

  const compare = useEffectEvent((loaded: Me) => {
    if (loaded.tenant_id !== session.tenantId) return;
    const current = fingerprint({
      ...loaded,
      platformPermissions: loaded.platform_permissions,
    });
    // If it fails, the regular renewal follows.
    if (current !== fingerprint(session)) store.refresh().catch(() => null);
  });

  useEffect(() => {
    if (me) compare(me);
  }, [me]);

  return null;
}
