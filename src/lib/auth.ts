/** Auth.js on the server. Only this file and lib/auth-client.ts import it (ADR-015). */
import { headers } from "next/headers";
import NextAuth, { CredentialsSignin, type User } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { z } from "zod";

import type { Challenge, TokenPair } from "@/features/auth/types/auth.types";
import { authCookies } from "@/lib/auth-cookies";
import {
  renewIfNeeded,
  startSession,
  switchTenant,
} from "@/lib/backend-session";
import { serverEnv } from "@/lib/env";
import { ServerApiError, callBackend, type Visitor } from "@/lib/server-api";
import { encodeChallenge } from "@/lib/sign-in-code";

/** Its `code` reaches the browser. It is a backend code or a two-factor challenge. */
class SignInRefused extends CredentialsSignin {
  constructor(code: string) {
    super();
    this.code = code;
  }
}

const passwordInput = z.object({
  identifier: z.string(),
  password: z.string(),
});
const codeInput = z.object({ challengeId: z.string(), code: z.string() });
const updateInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("refresh") }),
  z.object({ action: z.literal("switch-tenant"), tenantId: z.uuid() }),
]);

async function currentVisitor(): Promise<Visitor> {
  const incoming = await headers();
  return {
    forwardedFor: incoming.get("x-forwarded-for"),
    userAgent: incoming.get("user-agent"),
  };
}

async function signInAtBackend(path: string, body: unknown): Promise<User> {
  const visitor = await currentVisitor();
  try {
    const result = await callBackend<TokenPair | Challenge>(path, {
      body,
      visitor,
    });
    if (result.status === "two_factor_required") {
      throw new SignInRefused(encodeChallenge(result));
    }
    const backend = await startSession(result, visitor);
    return { id: backend.userId, backend };
  } catch (error) {
    if (error instanceof ServerApiError) throw new SignInRefused(error.code);
    throw error;
  }
}

export const isGoogleEnabled = () => Boolean(serverEnv().AUTH_GOOGLE_ID);

export const { handlers, auth } = NextAuth(() => {
  const env = serverEnv();
  const isSecure = env.AUTH_URL.startsWith("https:");
  return {
    secret: env.AUTH_SECRET,
    trustHost: true,
    useSecureCookies: isSecure,
    cookies: authCookies(isSecure),
    pages: { signIn: "/login", error: "/login" },
    // As long as the backend's refresh token.
    session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
    logger: {
      error(error) {
        // A wrong password is not a fault.
        if (!(error instanceof CredentialsSignin)) console.error(error);
      },
    },
    providers: [
      Credentials({
        id: "password",
        credentials: { identifier: {}, password: {} },
        authorize: (input) =>
          signInAtBackend("/auth/login", passwordInput.parse(input)),
      }),
      Credentials({
        id: "two-factor",
        credentials: { challengeId: {}, code: {} },
        authorize: (input) => {
          const { challengeId, code } = codeInput.parse(input);
          return signInAtBackend("/auth/2fa/verify", {
            challenge_id: challengeId,
            code,
          });
        },
      }),
      ...(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET
        ? [
            Google({
              clientId: env.AUTH_GOOGLE_ID,
              clientSecret: env.AUTH_GOOGLE_SECRET,
            }),
          ]
        : []),
    ],
    callbacks: {
      async jwt({ token, user, account, trigger, session }) {
        if (account?.provider === "google") {
          const signedIn = await signInAtBackend("/auth/google", {
            id_token: account.id_token,
          });
          return { sub: signedIn.id, backend: signedIn.backend };
        }
        if (user?.backend) return { sub: user.id, backend: user.backend };
        if (!token.backend) return null;

        const { backend } = token;
        const visitor = await currentVisitor();
        const change =
          trigger === "update"
            ? updateInput.safeParse(session).data
            : undefined;

        if (change?.action === "switch-tenant") {
          try {
            return {
              sub: token.sub,
              backend: await switchTenant(backend, change.tenantId, visitor),
            };
          } catch (error) {
            const refused = error instanceof ServerApiError ? error : null;
            if (refused?.status === 401) return null;
            const code = refused?.code ?? "UNKNOWN";
            const current = await renewIfNeeded(backend, visitor);
            return current && { sub: token.sub, backend: current, error: code };
          }
        }

        const renewed = await renewIfNeeded(backend, visitor, {
          force: change?.action === "refresh",
        });
        return renewed && { sub: token.sub, backend: renewed };
      },
      session({ session, token }) {
        const { backend } = token;
        if (!backend) return session;
        return {
          expires: session.expires,
          user: { id: backend.userId },
          tenantId: backend.tenantId,
          tenants: backend.tenants,
          platformPermissions: backend.platformPermissions,
          permissions: backend.permissions,
          modules: backend.modules,
          accessToken: backend.accessToken,
          error: token.error,
        };
      },
    },
    events: {
      async signOut(message) {
        const backend = "token" in message ? message.token?.backend : undefined;
        if (!backend) return;
        const visitor = await currentVisitor();
        const current = await renewIfNeeded(backend, visitor);
        if (!current) return;
        await callBackend("/auth/logout", {
          body: { refresh_token: current.refreshToken },
          visitor,
        }).catch(() => undefined);
      },
    },
  };
});
