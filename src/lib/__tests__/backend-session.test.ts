import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/test/server";

import {
  forgetRotations,
  renewIfNeeded,
  startSession,
  switchTenant,
  type BackendSession,
} from "../backend-session";
import { ServerApiError } from "../server-api";

const API = process.env.NEXT_PUBLIC_API_URL;
let used: string[];

const pair = (n: string) => ({
  status: "signed_in",
  access_token: `access-${n}`,
  refresh_token: `refresh-${n}`,
  token_type: "bearer",
  expires_in: 900,
});
const me = {
  user: { id: "u1" },
  tenants: [{ id: "t1", name: "One", slug: "one", suspended: false }],
  platform_permissions: [],
  tenant_id: "t1",
  permissions: { "users.user.read": "all" },
  modules: ["hrm"],
};
const fail = (status: number, code: string) =>
  HttpResponse.json(
    { success: false, message: "m", code, request_id: "r" },
    { status }
  );
const ok = (data: unknown) =>
  HttpResponse.json({ success: true, message: "m", data });

const session = (extra: Partial<BackendSession> = {}): BackendSession => ({
  accessToken: "access-1",
  refreshToken: "refresh-1",
  refreshAt: 0,
  userId: "u1",
  tenantId: "t1",
  tenants: me.tenants,
  platformPermissions: [],
  permissions: {},
  modules: [],
  ...extra,
});

/** Like the real one: a refresh token works once. */
function rotation(path: string) {
  return http.post(`${API}${path}`, async ({ request }) => {
    const { refresh_token } = (await request.json()) as {
      refresh_token: string;
    };
    if (used.includes(refresh_token)) return fail(401, "REFRESH_TOKEN_REUSED");
    used.push(refresh_token);
    const next = Number(refresh_token.split("-")[1]) + 1;
    return ok(pair(String(next)));
  });
}

beforeEach(() => {
  used = [];
  forgetRotations();
  server.use(
    http.get(`${API}/auth/me`, () => ok(me)),
    rotation("/auth/refresh"),
    rotation("/auth/switch-tenant")
  );
});

describe("startSession", () => {
  it("adds who the person is and what they may do", async () => {
    const started = await startSession(
      { ...pair("1"), status: "signed_in", token_type: "bearer" },
      null
    );
    expect(started).toMatchObject({
      accessToken: "access-1",
      userId: "u1",
      tenantId: "t1",
      permissions: { "users.user.read": "all" },
      modules: ["hrm"],
    });
    expect(started.refreshAt).toBeGreaterThan(Date.now());
  });
});

describe("renewIfNeeded", () => {
  it("leaves a fresh session alone", async () => {
    const fresh = session({ refreshAt: Date.now() + 60_000 });
    expect(await renewIfNeeded(fresh, null)).toBe(fresh);
    expect(used).toEqual([]);
  });

  it("renews a fresh session when asked to", async () => {
    const fresh = session({ refreshAt: Date.now() + 60_000 });
    const renewed = await renewIfNeeded(fresh, null, { force: true });
    expect(renewed?.refreshToken).toBe("refresh-2");
  });

  it("uses the refresh token once for requests at the same time", async () => {
    const results = await Promise.all(
      [1, 2, 3].map(() => renewIfNeeded(session(), null))
    );
    expect(used).toEqual(["refresh-1"]);
    expect(results.map((r) => r?.refreshToken)).toEqual(
      Array(3).fill("refresh-2")
    );
  });

  it("gives the new session to a request that still has the old cookie", async () => {
    await renewIfNeeded(session(), null);
    const late = await renewIfNeeded(session(), null);
    expect(late?.refreshToken).toBe("refresh-2");
    expect(used).toEqual(["refresh-1"]);
  });

  it("ends the session when the backend refuses the token", async () => {
    used.push("refresh-1");
    expect(await renewIfNeeded(session(), null)).toBeNull();
  });

  it("keeps the session while the backend is down", async () => {
    server.use(http.post(`${API}/auth/refresh`, () => HttpResponse.error()));
    const old = session();
    expect(await renewIfNeeded(old, null)).toBe(old);
  });

  it("keeps the new tokens when only the profile fails", async () => {
    server.use(http.get(`${API}/auth/me`, () => fail(500, "INTERNAL_ERROR")));
    const renewed = await renewIfNeeded(session({ modules: ["crm"] }), null);
    expect(renewed).toMatchObject({
      refreshToken: "refresh-2",
      modules: ["crm"],
    });
  });

  it("passes on the visitor's address and browser", async () => {
    const seen = vi.fn();
    server.use(
      http.post(`${API}/auth/refresh`, ({ request }) => {
        seen(
          request.headers.get("x-forwarded-for"),
          request.headers.get("user-agent")
        );
        return ok(pair("2"));
      })
    );
    await renewIfNeeded(session(), {
      forwardedFor: "203.0.113.9",
      userAgent: "Browser/1.0",
    });
    expect(seen).toHaveBeenCalledWith("203.0.113.9", "Browser/1.0");
  });
});

describe("switchTenant", () => {
  it("continues from a renewal that is already running", async () => {
    const [, switched] = await Promise.all([
      renewIfNeeded(session(), null),
      switchTenant(session(), "t2", null),
    ]);
    expect(used).toEqual(["refresh-1", "refresh-2"]);
    expect(switched.refreshToken).toBe("refresh-3");
  });

  it("reports a refusal with the backend's code", async () => {
    server.use(
      http.post(`${API}/auth/switch-tenant`, () => fail(403, "NOT_A_MEMBER"))
    );
    const attempt = switchTenant(session(), "t9", null);
    await expect(attempt).rejects.toBeInstanceOf(ServerApiError);
    await expect(attempt).rejects.toMatchObject({ code: "NOT_A_MEMBER" });
  });
});
