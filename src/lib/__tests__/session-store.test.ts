import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/test/server";
import { sessionFixture } from "@/test/fixtures";

import type { AppSession } from "../auth-client";
import { createSessionStore } from "../session-store";

const SESSION = "*/api/auth/session";
const leave = vi.fn(async () => {});
let bodies: unknown[];

beforeEach(() => {
  bodies = [];
  server.use(
    http.get("*/api/auth/csrf", () => HttpResponse.json({ csrfToken: "csrf" }))
  );
});

const reply = (session: AppSession | null) =>
  new HttpResponse(JSON.stringify(session), {
    headers: { "Content-Type": "application/json" },
  });

const answer = (session: AppSession | null) =>
  server.use(
    http.post(SESSION, async ({ request }) => {
      bodies.push(await request.json());
      return reply(session);
    }),
    http.get(SESSION, () => reply(session))
  );

const make = () => createSessionStore(sessionFixture(), leave);

describe("session store", () => {
  it("returns the new access token after a refresh", async () => {
    answer(sessionFixture({ accessToken: "new" }));
    const store = make();
    expect(await store.refresh()).toBe("new");
    expect(store.getAccessToken()).toBe("new");
    expect(bodies).toEqual([
      { csrfToken: "csrf", data: { action: "refresh" } },
    ]);
  });

  it("says so when the session has ended", async () => {
    answer(null);
    expect(await make().refresh()).toBeNull();
  });

  it("does not take a lost connection for the end of the session", async () => {
    server.use(http.post(SESSION, () => HttpResponse.error()));
    const store = make();
    await expect(store.refresh()).rejects.toThrow();
    expect(store.getAccessToken()).toBe("access");
    expect(leave).not.toHaveBeenCalled();
  });

  it("asks once when several parts refresh together", async () => {
    answer(sessionFixture({ accessToken: "new" }));
    const store = make();
    await Promise.all([store.refresh(), store.refresh(), store.refresh()]);
    expect(bodies).toHaveLength(1);
  });

  it("switches company and tells the page", async () => {
    answer(sessionFixture({ tenantId: "t2" }));
    const store = make();
    const onChange = vi.fn();
    store.subscribe(onChange);
    expect(await store.switchTenant("t2")).toBeNull();
    expect(store.get().tenantId).toBe("t2");
    expect(onChange).toHaveBeenCalled();
    expect(bodies).toEqual([
      { csrfToken: "csrf", data: { action: "switch-tenant", tenantId: "t2" } },
    ]);
  });

  it("returns the backend's code when the switch is refused", async () => {
    answer(sessionFixture({ error: "NOT_A_MEMBER" }));
    expect(await make().switchTenant("t9")).toBe("NOT_A_MEMBER");
  });

  it("signs out when a check finds that the session has ended", async () => {
    answer(null);
    await make().check();
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it("ignores a failed check", async () => {
    server.use(http.get(SESSION, () => HttpResponse.error()));
    await make().check();
    expect(leave).not.toHaveBeenCalled();
  });
});
