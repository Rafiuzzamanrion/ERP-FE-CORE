import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/test/server";

import { baseApi } from "../base-api";
import type { SessionBridge } from "../session-bridge";
import { makeStore } from "../store";

const API = process.env.NEXT_PUBLIC_API_URL;
const api = baseApi.injectEndpoints({
  endpoints: (build) => ({
    probe: build.query<{ data: string }, string>({
      query: (id) => `/probe/${id}`,
    }),
  }),
});

let token: string | null;
let bridge: SessionBridge;
let seen: (string | null)[];

beforeEach(() => {
  token = "old";
  seen = [];
  bridge = {
    getAccessToken: () => token,
    refresh: vi.fn(async () => (token = "new")),
    signOut: vi.fn(async () => {}),
  };
  server.use(
    http.get(`${API}/probe/:id`, ({ request }) => {
      const header = request.headers.get("authorization");
      seen.push(header);
      return header === "Bearer new"
        ? HttpResponse.json({ data: "ok" })
        : HttpResponse.json(
            { success: false, code: "TOKEN_EXPIRED", message: "m" },
            { status: 401 }
          );
    })
  );
});

const probe = (store: ReturnType<typeof makeStore>, id: string) =>
  store.dispatch(api.endpoints.probe.initiate(id));

describe("baseQueryWithAuth", () => {
  it("sends the access token", async () => {
    token = "new";
    expect((await probe(makeStore(bridge), "1")).data).toEqual({ data: "ok" });
    expect(bridge.refresh).not.toHaveBeenCalled();
  });

  it("renews the session after a 401 and tries again", async () => {
    expect((await probe(makeStore(bridge), "1")).data).toEqual({ data: "ok" });
    expect(seen).toEqual(["Bearer old", "Bearer new"]);
  });

  it("renews once for requests that fail together", async () => {
    const store = makeStore(bridge);
    const results = await Promise.all(
      ["1", "2", "3"].map((i) => probe(store, i))
    );
    expect(results.every((r) => r.isSuccess)).toBe(true);
    expect(bridge.refresh).toHaveBeenCalledTimes(1);
  });

  it("signs out when the session cannot be renewed", async () => {
    bridge.refresh = vi.fn(async () => null);
    expect((await probe(makeStore(bridge), "1")).isError).toBe(true);
    expect(bridge.signOut).toHaveBeenCalledTimes(1);
    expect(seen).toHaveLength(1);
  });

  it("does not sign out when the renewal cannot be reached", async () => {
    bridge.refresh = vi.fn(async () => {
      throw new Error("offline");
    });
    expect((await probe(makeStore(bridge), "1")).isError).toBe(true);
    expect(bridge.signOut).not.toHaveBeenCalled();
  });

  it("tries again only once", async () => {
    bridge.refresh = vi.fn(async () => (token = "still-bad"));
    expect((await probe(makeStore(bridge), "1")).isError).toBe(true);
    expect(seen).toHaveLength(2);
  });

  it("renews the session once the company is suspended, and does not sign out", async () => {
    token = "new";
    server.use(
      http.get(`${API}/probe/:id`, () =>
        HttpResponse.json(
          { success: false, code: "TENANT_SUSPENDED", message: "m" },
          { status: 403 }
        )
      )
    );
    expect((await probe(makeStore(bridge), "1")).isError).toBe(true);
    expect(bridge.refresh).toHaveBeenCalledTimes(1);
    expect(bridge.signOut).not.toHaveBeenCalled();
  });

  it("does not renew for somebody who is not signed in", async () => {
    token = null;
    await probe(makeStore(bridge), "1");
    expect(seen).toEqual([null]);
    expect(bridge.refresh).not.toHaveBeenCalled();
  });
});
