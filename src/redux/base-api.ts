import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";

import { publicEnv } from "@/lib/env";
import { toApiError } from "@/lib/error-messages";

import type { SessionBridge } from "./session-bridge";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: publicEnv.NEXT_PUBLIC_API_URL,
  timeout: 30_000,
  prepareHeaders: (headers, { extra }) => {
    const token = (extra as SessionBridge).getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

/** One renewal at a time for each session, however many requests fail together. */
const renewals = new WeakMap<SessionBridge, Promise<string | null>>();

function renew(bridge: SessionBridge) {
  let running = renewals.get(bridge);
  if (!running) {
    running = bridge
      .refresh()
      .then(async (token) => {
        if (!token) await bridge.signOut();
        return token;
      })
      .finally(() => renewals.delete(bridge));
    renewals.set(bridge, running);
  }
  return running;
}

export const baseQueryWithAuth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const bridge = api.extra as SessionBridge;
  const token = bridge.getAccessToken();
  const result = await rawBaseQuery(args, api, extraOptions);
  if (result.error && toApiError(result.error).code === "TENANT_SUSPENDED") {
    // The renewed session says so too, and then the page explains it.
    await renew(bridge).catch(() => null);
    return result;
  }
  if (result.error?.status !== 401 || !token) return result;

  // Another request may have renewed it while this one was on its way.
  const latest = bridge.getAccessToken();
  const renewed =
    latest && latest !== token ? latest : await renew(bridge).catch(() => null);
  return renewed ? rawBaseQuery(args, api, extraOptions) : result;
};

/** The only API slice. Each feature adds to it in its own <module>.api.ts. */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithAuth,
  tagTypes: [
    "Me",
    "Session",
    "Tenant",
    "Plan",
    "User",
    "Role",
    "Staff",
    "AuditLog",
    "Notification",
    "Organization",
    "Employee",
    "EmployeeDocument",
    "HrmSettings",
    "Lifecycle",
    "Import",
    "Approval",
    "ApprovalSettings",
  ],
  endpoints: () => ({}),
});
