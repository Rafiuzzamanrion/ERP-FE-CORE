import { baseApi } from "@/redux/base-api";
import type { ApiResponse } from "@/types/api";

import type {
  ActiveSession,
  Challenge,
  Me,
  RegisterInput,
} from "./types/auth.types";

/** Signing in, switching company and signing out go through lib/auth-client.ts. */
export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getMe: build.query<Me, void>({
      query: () => "/auth/me",
      transformResponse: (response: ApiResponse<Me>) => response.data,
      providesTags: ["Me"],
    }),
    register: build.mutation<Challenge, RegisterInput>({
      query: (body) => ({ url: "/auth/register", method: "POST", body }),
      transformResponse: (response: ApiResponse<Challenge>) => response.data,
    }),
    resendCode: build.mutation<void, { challenge_id: string }>({
      query: (body) => ({ url: "/auth/2fa/resend", method: "POST", body }),
    }),
    forgotPassword: build.mutation<void, { email: string }>({
      query: (body) => ({ url: "/auth/password/forgot", method: "POST", body }),
    }),
    resetPassword: build.mutation<void, { token: string; password: string }>({
      query: (body) => ({ url: "/auth/password/reset", method: "POST", body }),
    }),
    acceptInvite: build.mutation<
      void,
      { token: string; password?: string; accept_terms: true }
    >({
      query: (body) => ({ url: "/auth/invites/accept", method: "POST", body }),
    }),
    /** Afterwards the access token no longer works: renew the session at once. */
    changePassword: build.mutation<
      void,
      { current_password: string; new_password: string }
    >({
      query: (body) => ({ url: "/auth/password/change", method: "POST", body }),
      // The list of sessions reloads by the caller, once the token is new.
    }),
    listSessions: build.query<ActiveSession[], void>({
      query: () => "/auth/sessions",
      transformResponse: (response: ApiResponse<ActiveSession[]>) =>
        response.data,
      providesTags: ["Session"],
    }),
    endSession: build.mutation<void, string>({
      query: (id) => ({ url: `/auth/sessions/${id}`, method: "DELETE" }),
      invalidatesTags: ["Session"],
    }),
  }),
});

export const {
  useGetMeQuery,
  useRegisterMutation,
  useResendCodeMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useAcceptInviteMutation,
  useChangePasswordMutation,
  useListSessionsQuery,
  useEndSessionMutation,
} = authApi;
