import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SessionBridge } from "@/redux/session-bridge";

import { closeSocket, openSocket } from "../socket";

const fake = vi.hoisted(() => ({
  handlers: {} as Record<string, (value?: unknown) => void>,
  options: {} as { auth: (send: (data: unknown) => void) => void },
  active: false,
  connect: vi.fn(),
  disconnect: vi.fn(),
}));
vi.mock("socket.io-client", () => ({
  io: (_url: string, options: typeof fake.options) => {
    fake.options = options;
    return Object.assign(fake, {
      on: (event: string, handler: (value?: unknown) => void) => {
        fake.handlers[event] = handler;
      },
    });
  },
}));

let bridge: SessionBridge;
beforeEach(() => {
  vi.useFakeTimers();
  fake.connect.mockClear();
  fake.active = false;
  bridge = {
    getAccessToken: () => "token",
    refresh: vi.fn(async () => "new"),
    signOut: vi.fn(async () => {}),
  };
  openSocket(bridge);
});
afterEach(() => {
  closeSocket();
  vi.useRealTimers();
});

describe("socket", () => {
  it("sends the current token with every connection", () => {
    const send = vi.fn();
    fake.options.auth(send);
    expect(send).toHaveBeenCalledWith({ token: "token" });
  });

  it("renews the session when the server closes it, then connects", async () => {
    fake.handlers.disconnect?.("io server disconnect");
    await vi.advanceTimersByTimeAsync(0);
    expect(bridge.refresh).toHaveBeenCalledTimes(1);
    expect(fake.connect).toHaveBeenCalledTimes(1);
  });

  it("leaves an ordinary lost connection to socket.io", async () => {
    fake.handlers.disconnect?.("transport close");
    fake.active = true;
    fake.handlers.connect_error?.();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(bridge.refresh).not.toHaveBeenCalled();
  });

  it("waits before it tries again after a second refusal", async () => {
    fake.handlers.connect_error?.();
    await vi.advanceTimersByTimeAsync(0);
    fake.handlers.connect_error?.();
    await vi.advanceTimersByTimeAsync(29_000);
    expect(fake.connect).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(fake.connect).toHaveBeenCalledTimes(2);
  });

  it("signs out when the session has ended", async () => {
    bridge.refresh = vi.fn(async () => null);
    fake.handlers.disconnect?.("io server disconnect");
    await vi.advanceTimersByTimeAsync(0);
    expect(bridge.signOut).toHaveBeenCalledTimes(1);
    expect(fake.connect).not.toHaveBeenCalled();
  });
});
