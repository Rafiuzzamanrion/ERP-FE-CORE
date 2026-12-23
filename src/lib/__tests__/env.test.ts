import { describe, expect, it } from "vitest";

import { parsePublicEnv, parseServerEnv } from "../env";

const DEV_SECRET = "dev-only-secret-dev-only-secret-dev-only";
const server = { AUTH_SECRET: DEV_SECRET, AUTH_URL: "http://localhost:3010" };

describe("environment variables", () => {
  it("names every variable that is missing", () => {
    expect(() => parsePublicEnv({})).toThrow(
      /NEXT_PUBLIC_API_URL[\s\S]*NEXT_PUBLIC_SOCKET_URL/
    );
  });

  it("treats empty Google variables as off", () => {
    const env = parseServerEnv({
      ...server,
      AUTH_GOOGLE_ID: "",
      AUTH_GOOGLE_SECRET: "",
    });
    expect(env.AUTH_GOOGLE_ID).toBeUndefined();
  });

  it("refuses half of the Google variables", () => {
    expect(() => parseServerEnv({ ...server, AUTH_GOOGLE_ID: "id" })).toThrow(
      /AUTH_GOOGLE_SECRET/
    );
  });

  it("refuses a short secret", () => {
    expect(() => parseServerEnv({ ...server, AUTH_SECRET: "short" })).toThrow(
      /AUTH_SECRET/
    );
  });

  it("refuses the example secret on an https address", () => {
    const https = { ...server, AUTH_URL: "https://erp.example.com" };
    expect(() => parseServerEnv(https)).toThrow(/Replace the example value/);
    expect(parseServerEnv(server).AUTH_SECRET).toBe(DEV_SECRET);
  });
});
