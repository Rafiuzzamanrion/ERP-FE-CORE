import { baseApi } from "@/redux/base-api";
import type { ApiResponse, Paginated } from "@/types/api";

import type {
  Tenant,
  TenantDetail,
  TenantListQuery,
} from "./types/tenants.types";

export const tenantsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCurrentTenant: build.query<TenantDetail, void>({
      query: () => "/tenants/current",
      transformResponse: (response: ApiResponse<TenantDetail>) => response.data,
      providesTags: ["Tenant"],
    }),
    listTenants: build.query<Paginated<Tenant>, TenantListQuery>({
      query: (params) => ({ url: "/platform/tenants", params }),
      providesTags: ["Tenant"],
    }),
  }),
});

export const { useGetCurrentTenantQuery, useListTenantsQuery } = tenantsApi;
