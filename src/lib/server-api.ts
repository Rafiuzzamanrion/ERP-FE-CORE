/** Calls the API from the Next.js server. The browser uses RTK Query instead. */
import { toApiError } from "@/lib/error-messages";
import { publicEnv, serverEnv } from "@/lib/env";
import type { ApiResponse } from "@/types/api";

export class ServerApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number
  ) {
    super(code);
    this.name = "ServerApiError";
  }
}

/** Who is really asking. The backend sees only this server otherwise. */
export interface Visitor {
  /** Without the address, all visitors share one rate limit. */
  forwardedFor: string | null;
  /** Names the browser in the list of active sessions. */
  userAgent: string | null;
}

interface CallOptions {
  body?: unknown;
  accessToken?: string;
  visitor: Visitor | null;
}

export async function callBackend<T>(
  path: string,
  { body, accessToken, visitor }: CallOptions
): Promise<T> {
  const headers = new Headers();
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  if (visitor?.forwardedFor) {
    headers.set("X-Forwarded-For", visitor.forwardedFor);
  }
  if (visitor?.userAgent) headers.set("User-Agent", visitor.userAgent);

  // In production, going out and back in through Nginx would lose the visitor's address.
  const base = serverEnv().API_INTERNAL_URL ?? publicEnv.NEXT_PUBLIC_API_URL;
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ServerApiError("NETWORK_ERROR", 0);
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const { code } = toApiError({ status: response.status, data });
    throw new ServerApiError(code, response.status);
  }
  return (data as ApiResponse<T>).data;
}
