import { baseApi } from "@/redux/base-api";
import type { ApiResponse, Paginated } from "@/types/api";

import type {
  PermissionInfo,
  Role,
  RoleInput,
  StaffInput,
  StaffListQuery,
  StaffMember,
} from "./types/rbac.types";

export const rbacApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listRoles: build.query<Role[], void>({
      query: () => "/roles",
      transformResponse: (response: ApiResponse<Role[]>) => response.data,
      providesTags: ["Role"],
    }),
    listPermissions: build.query<PermissionInfo[], void>({
      query: () => "/permissions",
      transformResponse: (response: ApiResponse<PermissionInfo[]>) =>
        response.data,
      // The list depends on the modules that the company has.
      providesTags: ["Tenant"],
    }),
    createRole: build.mutation<Role, RoleInput>({
      query: (body) => ({ url: "/roles", method: "POST", body }),
      transformResponse: (response: ApiResponse<Role>) => response.data,
      invalidatesTags: ["Role", "AuditLog"],
    }),
    updateRole: build.mutation<Role, { id: string; body: RoleInput }>({
      query: ({ id, body }) => ({ url: `/roles/${id}`, method: "PATCH", body }),
      transformResponse: (response: ApiResponse<Role>) => response.data,
      invalidatesTags: ["Role", "User", "AuditLog"],
    }),
    deleteRole: build.mutation<void, string>({
      query: (id) => ({ url: `/roles/${id}`, method: "DELETE" }),
      // Also after a refusal: then somebody else has given the role to a person.
      invalidatesTags: ["Role", "AuditLog"],
    }),
    listStaff: build.query<Paginated<StaffMember>, StaffListQuery>({
      query: (params) => ({ url: "/platform/staff", params }),
      providesTags: ["Staff"],
    }),
    assignStaff: build.mutation<StaffMember, StaffInput>({
      query: (body) => ({ url: "/platform/staff", method: "PUT", body }),
      transformResponse: (response: ApiResponse<StaffMember>) => response.data,
      invalidatesTags: ["Staff", "AuditLog"],
    }),
    removeStaff: build.mutation<void, string>({
      query: (userId) => ({
        url: `/platform/staff/${userId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Staff", "AuditLog"],
    }),
  }),
});

export const {
  useListRolesQuery,
  useListPermissionsQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
  useListStaffQuery,
  useAssignStaffMutation,
  useRemoveStaffMutation,
} = rbacApi;
