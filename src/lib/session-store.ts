import type { SessionBridge } from "@/redux/session-bridge";

import { changeSession, readSession, type AppSession } from "./auth-client";

export interface SessionStore extends SessionBridge {
  get(): AppSession;
  subscribe(listener: () => void): () => void;
  /** Null when it worked, or the code of the error. */
  switchTenant(tenantId: string): Promise<string | null>;
  /** Picks up a renewed session, and notices when it has ended. */
  check(): Promise<void>;
}

/**
 * The session in the browser. Auth.js has its own provider, but that one gives null both
 * when a session has ended and when the network fails, and then signs people out.
 */
export function createSessionStore(
  initial: AppSession,
  leave: () => Promise<void>
): SessionStore {
  let session = initial;
  let refreshing: Promise<string | null> | undefined;
  const listeners = new Set<() => void>();

  const accept = (next: AppSession | null) => {
    if (!next) return null;
    session = next;
    listeners.forEach((listener) => listener());
    return next;
  };

  return {
    get: () => session,
    getAccessToken: () => session.accessToken,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    refresh() {
      refreshing ??= changeSession({ action: "refresh" })
        .then((next) => accept(next)?.accessToken ?? null)
        .finally(() => (refreshing = undefined));
      return refreshing;
    },
    async switchTenant(tenantId) {
      const next = await changeSession({ action: "switch-tenant", tenantId });
      if (!accept(next)) return "INVALID_REFRESH_TOKEN";
      return next?.error ?? null;
    },
    async check() {
      try {
        if (!accept(await readSession())) await leave();
      } catch {
        // Offline. The next check will tell.
      }
    },
    signOut: leave,
  };
}
