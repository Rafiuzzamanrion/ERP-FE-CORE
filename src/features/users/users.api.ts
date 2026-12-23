import { baseApi } from "@/redux/base-api";
import type { ApiResponse, Paginated } from "@/types/api";

import type {
  InviteInput,
  Member,
  Profile,
  ProfileInput,
  UserListQuery,
} from "./types/users.types";

export const usersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listUsers: build.query<Paginated<Member>, UserListQuery>({
      query: (params) => ({ url: "/users", params }),
      providesTags: ["User"],
    }),
    inviteUser: build.mutation<Member, InviteInput>({
      query: (body) => ({ url: "/users/invite", method: "POST", body }),
      transformResponse: (response: ApiResponse<Member>) => response.data,
      invalidatesTags: ["User", "Role", "AuditLog"],
    }),
    resendInvite: build.mutation<void, string>({
      query: (id) => ({ url: `/users/${id}/resend-invite`, method: "POST" }),
      invalidatesTags: ["AuditLog"],
    }),
    cancelInvite: build.mutation<void, string>({
      query: (id) => ({ url: `/users/${id}/cancel-invite`, method: "POST" }),
      invalidatesTags: ["User", "AuditLog"],
    }),
    setUserRoles: build.mutation<void, { id: string; role_ids: string[] }>({
      query: ({ id, role_ids }) => ({
        url: `/users/${id}/roles`,
        method: "PUT",
        body: { role_ids },
      }),
      invalidatesTags: ["User", "Role", "AuditLog"],
    }),
    deactivateUser: build.mutation<void, string>({
      query: (id) => ({ url: `/users/${id}/deactivate`, method: "POST" }),
      invalidatesTags: ["User", "AuditLog"],
    }),
    reactivateUser: build.mutation<void, string>({
      query: (id) => ({ url: `/users/${id}/reactivate`, method: "POST" }),
      invalidatesTags: ["User", "AuditLog"],
    }),
    updateProfile: build.mutation<Profile, ProfileInput>({
      query: (body) => ({ url: "/users/me", method: "PATCH", body }),
      transformResponse: (response: ApiResponse<Profile>) => response.data,
      invalidatesTags: ["Me", "User"],
    }),
    setAvatar: build.mutation<void, File>({
      query: (file) => {
        const body = new FormData();
        body.append("file", file);
        return { url: "/users/me/avatar", method: "PUT", body };
      },
      invalidatesTags: ["Me", "User"],
    }),
    removeAvatar: build.mutation<void, void>({
      query: () => ({ url: "/users/me/avatar", method: "DELETE" }),
      invalidatesTags: ["Me", "User"],
    }),
  }),
});

export const {
  useListUsersQuery,
  useInviteUserMutation,
  useResendInviteMutation,
  useCancelInviteMutation,
  useSetUserRolesMutation,
  useDeactivateUserMutation,
  useReactivateUserMutation,
  useUpdateProfileMutation,
  useSetAvatarMutation,
  useRemoveAvatarMutation,
} = usersApi;
