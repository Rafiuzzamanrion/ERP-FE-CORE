/** Calls the API from the Next.js server. The browser uses RTK Query instead. */
import { toApiError } from "@/lib/error-messages";
import { publicEnv } from "@/lib/env";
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

interface CallOptions {
  body?: unknown;
  accessToken?: string;
  /** The visitor's address. Without it, all visitors share one rate limit. */
  forwardedFor: string | null;
}

export async function callBackend<T>(
  path: string,
  { body, accessToken, forwardedFor }: CallOptions
): Promise<T> {
  const headers = new Headers();
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  if (forwardedFor) headers.set("X-Forwarded-For", forwardedFor);

  let response: Response;
  try {
    response = await fetch(`${publicEnv.NEXT_PUBLIC_API_URL}${path}`, {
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
