"use client";

import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useState,
  type ReactNode,
} from "react";

import {
  closeSocket,
  openSocket,
  type AppSocket,
  type ServerEvents,
} from "@/lib/socket";

import { useSession, useSessionStore } from "./session-provider";

const SocketContext = createContext<AppSocket | null>(null);

/** One connection for each company: the server puts it in that company's room. */
export function SocketProvider({ children }: { children: ReactNode }) {
  const store = useSessionStore();
  const { tenantId } = useSession();
  const [socket, setSocket] = useState<AppSocket | null>(null);

  useEffect(() => {
    // A moment later, so that React's double mount in development opens only one.
    const timer = setTimeout(() => setSocket(openSocket(store)), 0);
    return () => {
      clearTimeout(timer);
      closeSocket();
    };
  }, [store, tenantId]);

  return <SocketContext value={socket}>{children}</SocketContext>;
}

export function useSocketEvent<E extends keyof ServerEvents>(
  event: E,
  handler: ServerEvents[E]
) {
  const socket = useContext(SocketContext);
  const onEvent = useEffectEvent((...args: Parameters<ServerEvents[E]>) =>
    (handler as (...values: Parameters<ServerEvents[E]>) => void)(...args)
  );
  useEffect(() => {
    if (!socket) return;
    const listener = (...args: Parameters<ServerEvents[E]>) => onEvent(...args);
    socket.on(event, listener as never);
    return () => {
      socket.off(event, listener as never);
    };
  }, [socket, event]);
}
