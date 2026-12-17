import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

import env from "@/config/env";

// TODO(auth): attach the Auth.js session token and handle 401 responses here.
export const baseQuery = fetchBaseQuery({
  baseUrl: env.apiUrl,
  credentials: "include",
});

// Features add endpoints with apiSlice.injectEndpoints() and cache tags with
// apiSlice.enhanceEndpoints({ addTagTypes: [...] }).
export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: [],
  keepUnusedDataFor: 300,
  refetchOnMountOrArgChange: true,
  refetchOnReconnect: true,
  endpoints: () => ({}),
});
