import { baseApi } from "@/redux/base-api";
import type { ApiResponse, Paginated } from "@/types/api";

import type {
  ApprovalRequest,
  ApprovalSettings,
  ApprovalTask,
  Delegation,
  DelegationInput,
  PersonName,
  Preview,
  PreviewInput,
  RequestDetail,
  RequestListQuery,
  SearchQuery,
  SubjectType,
  Workflow,
  WorkflowInput,
} from "./types/approvals.types";

const dataOf = <T>(response: ApiResponse<T>) => response.data;

/** What the decision changes reaches the other modules through these. */
const DECIDED = ["Approval", "Lifecycle", "AuditLog"] as const;
const CONFIGURED = ["ApprovalSettings", "AuditLog"] as const;

export const approvalsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listTasks: build.query<Paginated<ApprovalTask>, SearchQuery>({
      query: (params) => ({ url: "/approvals/tasks", params: { ...params } }),
      providesTags: ["Approval"],
    }),
    countTasks: build.query<number, void>({
      query: () => "/approvals/tasks/count",
      transformResponse: dataOf<number>,
      providesTags: ["Approval"],
    }),
    decideTask: build.mutation<
      void,
      { id: string; approve: boolean; comment: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/approvals/tasks/${id}/decide`,
        method: "POST",
        body,
      }),
      // Also after a refusal: somebody else may have decided first.
      invalidatesTags: DECIDED,
    }),
    listRequests: build.query<Paginated<ApprovalRequest>, RequestListQuery>({
      query: (params) => ({
        url: "/approvals/requests",
        params: { ...params },
      }),
      providesTags: ["Approval"],
    }),
    getRequest: build.query<RequestDetail, string>({
      query: (id) => `/approvals/requests/${id}`,
      transformResponse: dataOf<RequestDetail>,
      providesTags: ["Approval"],
    }),
    withdrawRequest: build.mutation<void, string>({
      query: (id) => ({
        url: `/approvals/requests/${id}/withdraw`,
        method: "POST",
      }),
      invalidatesTags: DECIDED,
    }),

    // --- Delegations ---------------------------------------------------------------

    listDelegations: build.query<Delegation[], void>({
      query: () => "/approvals/delegations",
      transformResponse: dataOf<Delegation[]>,
      providesTags: ["Approval"],
    }),
    createDelegation: build.mutation<Delegation, DelegationInput>({
      query: (body) => ({
        url: "/approvals/delegations",
        method: "POST",
        body,
      }),
      transformResponse: dataOf<Delegation>,
      invalidatesTags: ["Approval", "AuditLog"],
    }),
    deleteDelegation: build.mutation<void, string>({
      query: (id) => ({
        url: `/approvals/delegations/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Approval", "AuditLog"],
    }),
    /** Names only: everybody may choose a colleague. */
    listPeople: build.query<Paginated<PersonName>, SearchQuery>({
      query: (params) => ({ url: "/approvals/people", params: { ...params } }),
      providesTags: ["User"],
    }),

    // --- Workflows -----------------------------------------------------------------

    listSubjectTypes: build.query<SubjectType[], void>({
      query: () => "/approvals/subject-types",
      transformResponse: dataOf<SubjectType[]>,
      providesTags: ["ApprovalSettings"],
    }),
    listWorkflows: build.query<Workflow[], void>({
      query: () => "/approvals/workflows",
      transformResponse: dataOf<Workflow[]>,
      providesTags: ["ApprovalSettings"],
    }),
    saveWorkflow: build.mutation<
      Workflow,
      { id?: string; body: WorkflowInput & { subject_type?: string } }
    >({
      query: ({ id, body }) => ({
        url: `/approvals/workflows${id ? `/${id}` : ""}`,
        method: id ? "PUT" : "POST",
        body,
      }),
      transformResponse: dataOf<Workflow>,
      invalidatesTags: CONFIGURED,
    }),
    /** A mutation, because it is asked for with a button, and changes nothing. */
    testWorkflow: build.mutation<Preview, PreviewInput>({
      query: (body) => ({
        url: "/approvals/workflows/test",
        method: "POST",
        body,
      }),
      transformResponse: dataOf<Preview>,
    }),
    getApprovalSettings: build.query<ApprovalSettings, void>({
      query: () => "/approvals/settings",
      transformResponse: dataOf<ApprovalSettings>,
      providesTags: ["ApprovalSettings"],
    }),
    updateApprovalSettings: build.mutation<ApprovalSettings, ApprovalSettings>({
      query: (body) => ({ url: "/approvals/settings", method: "PUT", body }),
      transformResponse: dataOf<ApprovalSettings>,
      invalidatesTags: CONFIGURED,
    }),
  }),
});

export const {
  useCountTasksQuery,
  useCreateDelegationMutation,
  useDecideTaskMutation,
  useDeleteDelegationMutation,
  useGetApprovalSettingsQuery,
  useGetRequestQuery,
  useListDelegationsQuery,
  useListPeopleQuery,
  useListRequestsQuery,
  useListSubjectTypesQuery,
  useListTasksQuery,
  useListWorkflowsQuery,
  useSaveWorkflowMutation,
  useTestWorkflowMutation,
  useUpdateApprovalSettingsMutation,
  useWithdrawRequestMutation,
} = approvalsApi;
