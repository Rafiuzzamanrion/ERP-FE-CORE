import { expect, it } from "vitest";

import { authCookies } from "../auth-cookies";

const names = (isSecure: boolean) =>
  Object.values(authCookies(isSecure)).map((cookie) => cookie.name);

it("never uses Auth.js's own names, which other local apps have too", () => {
  for (const name of [...names(false), ...names(true)]) {
    expect(name).toMatch(/^(__Secure-|__Host-)?erp\./);
  }
});

it("keeps the prefixes that make browsers insist on https", () => {
  expect(authCookies(true).sessionToken.name).toBe(
    "__Secure-erp.session-token"
  );
  expect(authCookies(true).csrfToken.name).toBe("__Host-erp.csrf-token");
  expect(authCookies(false).sessionToken.name).toBe("erp.session-token");
});
