import { baseApi } from "@/redux/base-api";
import type { Paginated } from "@/types/api";

import type { Member, UserListQuery } from "./types/users.types";

export const usersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listUsers: build.query<Paginated<Member>, UserListQuery>({
      query: (params) => ({ url: "/users", params }),
      providesTags: ["User"],
    }),
  }),
});

export const { useListUsersQuery } = usersApi;
