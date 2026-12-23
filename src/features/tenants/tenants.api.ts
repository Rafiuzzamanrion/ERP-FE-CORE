import { baseApi } from "@/redux/base-api";
import type { ApiResponse, Paginated } from "@/types/api";

import type {
  Plan,
  PlanInput,
  PlatformTenantDetail,
  TenantDetail,
  TenantInput,
  TenantListItem,
  TenantListQuery,
} from "./types/tenants.types";

const TENANT_CHANGED = ["Tenant", "AuditLog"] as const;

export const tenantsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCurrentTenant: build.query<TenantDetail, void>({
      query: () => "/tenants/current",
      transformResponse: (response: ApiResponse<TenantDetail>) => response.data,
      providesTags: ["Tenant"],
    }),
    updateCurrentTenant: build.mutation<void, TenantInput>({
      query: (body) => ({ url: "/tenants/current", method: "PATCH", body }),
      invalidatesTags: [...TENANT_CHANGED, "Me"],
    }),
    setLogo: build.mutation<void, File>({
      query: (file) => {
        const body = new FormData();
        body.append("file", file);
        return { url: "/tenants/current/logo", method: "PUT", body };
      },
      invalidatesTags: TENANT_CHANGED,
    }),
    removeLogo: build.mutation<void, void>({
      query: () => ({ url: "/tenants/current/logo", method: "DELETE" }),
      invalidatesTags: TENANT_CHANGED,
    }),
    listTenants: build.query<Paginated<TenantListItem>, TenantListQuery>({
      query: (params) => ({ url: "/platform/tenants", params }),
      providesTags: ["Tenant"],
    }),
    getTenant: build.query<PlatformTenantDetail, string>({
      query: (id) => `/platform/tenants/${id}`,
      transformResponse: (response: ApiResponse<PlatformTenantDetail>) =>
        response.data,
      providesTags: ["Tenant"],
    }),
    suspendTenant: build.mutation<void, { id: string; reason: string }>({
      query: ({ id, reason }) => ({
        url: `/platform/tenants/${id}/suspend`,
        method: "POST",
        body: { reason },
      }),
      invalidatesTags: TENANT_CHANGED,
    }),
    resumeTenant: build.mutation<void, string>({
      query: (id) => ({
        url: `/platform/tenants/${id}/resume`,
        method: "POST",
      }),
      invalidatesTags: TENANT_CHANGED,
    }),
    changePlan: build.mutation<void, { id: string; plan_code: string }>({
      query: ({ id, plan_code }) => ({
        url: `/platform/tenants/${id}/plan`,
        method: "PUT",
        body: { plan_code },
      }),
      invalidatesTags: TENANT_CHANGED,
    }),
    grantModule: build.mutation<
      void,
      { id: string; module: string; valid_until: string | null }
    >({
      query: ({ id, module, valid_until }) => ({
        url: `/platform/tenants/${id}/modules/${module}`,
        method: "PUT",
        body: { valid_until },
      }),
      invalidatesTags: TENANT_CHANGED,
    }),
    revokeModule: build.mutation<void, { id: string; module: string }>({
      query: ({ id, module }) => ({
        url: `/platform/tenants/${id}/modules/${module}`,
        method: "DELETE",
      }),
      invalidatesTags: TENANT_CHANGED,
    }),
    listPlans: build.query<Plan[], void>({
      query: () => "/platform/plans",
      transformResponse: (response: ApiResponse<Plan[]>) => response.data,
      providesTags: ["Plan"],
    }),
    updatePlan: build.mutation<void, { code: string; body: PlanInput }>({
      query: ({ code, body }) => ({
        url: `/platform/plans/${code}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Plan", ...TENANT_CHANGED],
    }),
  }),
});

export const {
  useGetCurrentTenantQuery,
  useUpdateCurrentTenantMutation,
  useSetLogoMutation,
  useRemoveLogoMutation,
  useListTenantsQuery,
  useGetTenantQuery,
  useSuspendTenantMutation,
  useResumeTenantMutation,
  useChangePlanMutation,
  useGrantModuleMutation,
  useRevokeModuleMutation,
  useListPlansQuery,
  useUpdatePlanMutation,
} = tenantsApi;
