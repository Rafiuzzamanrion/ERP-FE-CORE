import { baseApi } from "@/redux/base-api";
import type { ApiResponse } from "@/types/api";

import type { Role } from "./types/rbac.types";

export const rbacApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listRoles: build.query<Role[], void>({
      query: () => "/roles",
      transformResponse: (response: ApiResponse<Role[]>) => response.data,
      providesTags: ["Role"],
    }),
  }),
});

export const { useListRolesQuery } = rbacApi;
