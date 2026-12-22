import { baseApi } from "@/redux/base-api";
import type { ApiResponse } from "@/types/api";

import type { Challenge, Me, RegisterInput } from "./types/auth.types";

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
  }),
});

export const {
  useGetMeQuery,
  useRegisterMutation,
  useResendCodeMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useAcceptInviteMutation,
} = authApi;
