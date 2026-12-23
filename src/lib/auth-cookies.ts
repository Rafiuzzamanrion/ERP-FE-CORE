/**
 * Browsers share the cookies of localhost between all ports. With Auth.js's own names,
 * another local app that uses Auth.js would end our session, and we would end theirs.
 */
export function authCookies(isSecure: boolean) {
  const prefix = isSecure ? "__Secure-" : "";
  return {
    sessionToken: { name: `${prefix}erp.session-token` },
    callbackUrl: { name: `${prefix}erp.callback-url` },
    csrfToken: { name: `${isSecure ? "__Host-" : ""}erp.csrf-token` },
    pkceCodeVerifier: { name: `${prefix}erp.pkce.code_verifier` },
    state: { name: `${prefix}erp.state` },
    nonce: { name: `${prefix}erp.nonce` },
  };
}
