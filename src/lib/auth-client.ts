"use client";

/** Auth.js in the browser. Only this file and lib/auth.ts import it (ADR-015). */
import type { Session } from "next-auth";
import { signIn, signOut } from "next-auth/react";

import { decodeChallenge, type PendingChallenge } from "@/lib/sign-in-code";

export type AppSession = Session;

export type SignInResult =
  | { status: "signed_in" }
  | { status: "two_factor"; challenge: PendingChallenge }
  | { status: "refused"; code: string };

async function attempt(
  provider: string,
  input: Record<string, string>
): Promise<SignInResult> {
  try {
    const result = await signIn(provider, { ...input, redirect: false });
    if (!result?.error) return { status: "signed_in" };
    const challenge = decodeChallenge(result.code ?? "");
    if (challenge) return { status: "two_factor", challenge };
    return { status: "refused", code: result.code ?? "UNKNOWN" };
  } catch {
    return { status: "refused", code: "NETWORK_ERROR" };
  }
}

export const signInWithPassword = (identifier: string, password: string) =>
  attempt("password", { identifier, password });

export const signInWithCode = (challengeId: string, code: string) =>
  attempt("two-factor", { challengeId, code });

export const signInWithGoogle = () => signIn("google", { redirectTo: "/" });

export async function leave(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/auth/${path}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Auth ${path}: ${response.status}`);
  return (await response.json()) as T;
}

/** Null when the session has ended. Throws when that cannot be known. */
export const readSession = () => call<AppSession | null>("session");

export type SessionChange =
  { action: "refresh" } | { action: "switch-tenant"; tenantId: string };

/** Like `readSession`. The jwt callback in lib/auth.ts carries out the change. */
export async function changeSession(data: SessionChange) {
  const { csrfToken } = await call<{ csrfToken: string }>("csrf");
  return call<AppSession | null>("session", { csrfToken, data });
}
