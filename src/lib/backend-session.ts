/**
 * The backend's tokens, on the Next.js server.
 *
 * Every refresh token works once. If one comes back, the backend ends the whole
 * session. Several requests often carry the same cookie, so everything that uses a
 * refresh token goes through `rotate`, which remembers what each token turned into.
 * That memory is in this process: with more than one web container it must move to Redis.
 */
import type {
  Me,
  TenantOption,
  TokenPair,
} from "@/features/auth/types/auth.types";
import { ServerApiError, callBackend } from "@/lib/server-api";
import type { Permissions } from "@/types/roles";

export interface BackendSession {
  accessToken: string;
  refreshToken: string;
  /** Renew from this moment on, in milliseconds. Always before the token ends. */
  refreshAt: number;
  userId: string;
  tenantId: string | null;
  tenants: TenantOption[];
  platformPermissions: string[];
  permissions: Permissions;
  modules: string[];
}

const tokensOf = (pair: TokenPair) => ({
  accessToken: pair.access_token,
  refreshToken: pair.refresh_token,
  // Five minutes early, or after two thirds of a very short life.
  refreshAt:
    Date.now() +
    Math.max(pair.expires_in - 300, (pair.expires_in * 2) / 3) * 1000,
});

async function loadProfile(accessToken: string, forwardedFor: string | null) {
  const me = await callBackend<Me>("/auth/me", { accessToken, forwardedFor });
  return {
    userId: me.user.id,
    tenantId: me.tenant_id,
    tenants: me.tenants,
    platformPermissions: me.platform_permissions,
    permissions: me.permissions,
    modules: me.modules,
  };
}

export async function startSession(
  pair: TokenPair,
  forwardedFor: string | null
): Promise<BackendSession> {
  const profile = await loadProfile(pair.access_token, forwardedFor);
  return { ...tokensOf(pair), ...profile };
}

const REMEMBER_MS = 5 * 60_000;

// On globalThis, because Next.js may load this file once for the proxy and once for
// the route handlers.
const shared = globalThis as typeof globalThis & {
  __erpRotations?: Map<string, Promise<BackendSession>>;
};
const rotations = (shared.__erpRotations ??= new Map());

/** For tests. */
export const forgetRotations = () => rotations.clear();

/**
 * Follows a session to its newest version, in case the cookie is an old one, and then
 * calls `next` at once. Awaiting in between would let two requests spend one token.
 */
async function withNewest<T>(
  session: BackendSession,
  next: (current: BackendSession) => T | Promise<T>
): Promise<T> {
  let current = session;
  for (;;) {
    const rotated = rotations.get(current.refreshToken);
    if (!rotated) return next(current);
    current = await rotated;
  }
}

function rotate(
  session: BackendSession,
  path: string,
  body: Record<string, string>,
  forwardedFor: string | null
): Promise<BackendSession> {
  const key = session.refreshToken;
  const running = (async () => {
    const pair = await callBackend<TokenPair>(path, {
      body: { ...body, refresh_token: key },
      accessToken: session.accessToken,
      forwardedFor,
    });
    try {
      return await startSession(pair, forwardedFor);
    } catch (error) {
      // The old token is spent, so the new ones must survive a failing profile.
      if (error instanceof ServerApiError && error.status === 401) throw error;
      return { ...session, ...tokensOf(pair) };
    }
  })();
  rotations.set(key, running);
  running.then(
    () => {
      const timer = setTimeout(() => rotations.delete(key), REMEMBER_MS);
      timer.unref?.();
    },
    () => rotations.delete(key)
  );
  return running;
}

/** The session to continue with, or null when it has ended. */
export async function renewIfNeeded(
  session: BackendSession,
  forwardedFor: string | null,
  { force = false } = {}
): Promise<BackendSession | null> {
  try {
    return await withNewest(session, (current) => {
      // When forced, a request with an old cookie already gets a newer session.
      const isEnough = !force || current !== session;
      return isEnough && Date.now() < current.refreshAt
        ? current
        : rotate(current, "/auth/refresh", {}, forwardedFor);
    });
  } catch (error) {
    if (error instanceof ServerApiError && error.status === 401) return null;
    // The backend cannot be reached. That is no reason to sign anybody out.
    return session;
  }
}

export async function switchTenant(
  session: BackendSession,
  tenantId: string,
  forwardedFor: string | null
): Promise<BackendSession> {
  const current = await renewIfNeeded(session, forwardedFor);
  if (!current) throw new ServerApiError("INVALID_REFRESH_TOKEN", 401);
  return withNewest(current, (newest) =>
    rotate(newest, "/auth/switch-tenant", { tenant_id: tenantId }, forwardedFor)
  );
}
