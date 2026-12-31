import { io, type Socket } from "socket.io-client";

import type { ImportProgress } from "@/features/hrm/types/hrm.types";
import type { AppNotification } from "@/features/notifications/types/notifications.types";
import type { SessionBridge } from "@/redux/session-bridge";

import { publicEnv } from "./env";

/** What the server sends. The browser never sends anything back. */
export interface ServerEvents {
  notification: (notification: AppNotification) => void;
  "hrm.import.progress": (progress: ImportProgress) => void;
}

export type AppSocket = Socket<ServerEvents>;

const RETRY_MS = 30_000;

let socket: AppSocket | null = null;
let retry: ReturnType<typeof setTimeout> | undefined;

/** The one socket of this browser tab. Only for signed-in areas. */
export function openSocket(bridge: SessionBridge): AppSocket {
  closeSocket();
  const current: AppSocket = io(publicEnv.NEXT_PUBLIC_SOCKET_URL, {
    // A function, so that each new connection sends the newest token.
    auth: (send) => send({ token: bridge.getAccessToken() }),
    transports: ["websocket", "polling"],
  });
  socket = current;

  // The server closes the socket when its token ends, and refuses an old token. After
  // both, socket.io leaves it to us to connect again.
  let hasFailed = false;
  const reconnect = () => {
    clearTimeout(retry);
    retry = setTimeout(
      () => {
        bridge.refresh().then(
          (token) => {
            if (socket !== current) return;
            if (token) current.connect();
            else void bridge.signOut();
          },
          () => socket === current && reconnect()
        );
      },
      hasFailed ? RETRY_MS : 0
    );
    hasFailed = true;
  };
  current.on("connect", () => (hasFailed = false));
  current.on("connect_error", () => {
    if (!current.active) reconnect();
  });
  current.on("disconnect", (reason) => {
    if (reason === "io server disconnect") reconnect();
  });
  return current;
}

export function closeSocket(): void {
  clearTimeout(retry);
  socket?.disconnect();
  socket = null;
}
