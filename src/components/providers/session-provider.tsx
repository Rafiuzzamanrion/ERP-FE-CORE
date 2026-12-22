"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { leave, type AppSession } from "@/lib/auth-client";
import { createSessionStore, type SessionStore } from "@/lib/session-store";

const SessionContext = createContext<SessionStore | null>(null);

/** Often enough to renew the token before it ends. */
const CHECK_MS = 4 * 60_000;

interface SessionProviderProps {
  session: AppSession;
  children: ReactNode;
}

export function SessionProvider({ session, children }: SessionProviderProps) {
  const [store] = useState(() => createSessionStore(session, leave));

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible") void store.check();
    };
    const timer = setInterval(check, CHECK_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [store]);

  return <SessionContext value={store}>{children}</SessionContext>;
}

export function useSessionStore(): SessionStore {
  const store = useContext(SessionContext);
  if (!store) throw new Error("SessionProvider is missing");
  return store;
}

export function useSession(): AppSession {
  const store = useSessionStore();
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
