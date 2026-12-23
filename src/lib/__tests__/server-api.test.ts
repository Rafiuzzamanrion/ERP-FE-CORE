import { http, HttpResponse } from "msw";
import { afterEach, expect, it, vi } from "vitest";

import { server } from "@/test/server";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

const visitor = { forwardedFor: "203.0.113.9", userAgent: "Firefox" };

async function call(internal: string) {
  vi.stubEnv("AUTH_SECRET", "dev-only-secret-dev-only-secret-dev-only");
  vi.stubEnv("AUTH_URL", "http://localhost:3010");
  vi.stubEnv("API_INTERNAL_URL", internal);
  vi.resetModules();
  const { callBackend } = await import("../server-api");
  return callBackend<string>("/ping", { visitor });
}

const answer = (url: string) =>
  http.get(`${url}/ping`, ({ request }) =>
    HttpResponse.json({
      data: `${url} ${request.headers.get("x-forwarded-for")}`,
    })
  );

it("uses the public address of the API unless told otherwise", async () => {
  const url = process.env.NEXT_PUBLIC_API_URL as string;
  server.use(answer(url));
  expect(await call("")).toBe(`${url} 203.0.113.9`);
});

it("goes straight to the API inside the server's own network", async () => {
  server.use(answer("http://api:8000/api/v1"));
  expect(await call("http://api:8000/api/v1")).toBe(
    "http://api:8000/api/v1 203.0.113.9"
  );
});
