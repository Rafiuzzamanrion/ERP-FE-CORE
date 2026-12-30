import type { FetchBaseQueryError } from "@reduxjs/toolkit/query/react";

import { toApiDate } from "@/lib/date";
import { saveFile } from "@/lib/save-file";
import { baseApi } from "@/redux/base-api";
import type { ApiResponse, Paginated } from "@/types/api";

import type {
  Contact,
  ContactInput,
  CustomField,
  CustomFieldInput,
  DepartmentNode,
  DocumentInput,
  DocumentType,
  DocumentTypeInput,
  Employee,
  EmployeeDocument,
  EmployeeFilter,
  EmployeeListItem,
  EmployeeListQuery,
  HrmSettings,
  HrmSettingsInput,
  JobInput,
  JobRow,
  OrgChartPerson,
  OrgInput,
  OrgKind,
  OrgListQuery,
  OrgUnit,
  PersonalNumber,
  RecordState,
} from "./types/hrm.types";

const dataOf = <T>(response: ApiResponse<T>) => response.data;

const ORG_CHANGED = ["Organization", "Employee", "AuditLog"] as const;
const EMPLOYEE_CHANGED = ["Employee", "Organization", "AuditLog"] as const;
const DOCUMENT_CHANGED = ["EmployeeDocument", "Employee", "AuditLog"] as const;
const SETTINGS_CHANGED = ["HrmSettings", "AuditLog"] as const;

/** The API sends at most this many rows at once. */
const ALL = 100;

const fileBody = (file: File) => {
  const body = new FormData();
  body.append("file", file);
  return body;
};

const documentBody = ({ file, ...values }: DocumentInput) => {
  const body = fileBody(file);
  for (const [name, value] of Object.entries(values)) {
    if (value) body.append(name, value);
  }
  return body;
};

export const hrmApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // --- Organisation --------------------------------------------------------------

    listOrg: build.query<
      Paginated<OrgUnit>,
      { kind: OrgKind; query: OrgListQuery }
    >({
      query: ({ kind, query }) => ({
        url: `/hrm/${kind}`,
        params: { ...query },
      }),
      providesTags: ["Organization"],
    }),
    /** Everything in use, for a list to choose from. */
    listOrgOptions: build.query<OrgUnit[], OrgKind>({
      queryFn: async (kind, _api, _options, baseQuery) => {
        const rows: OrgUnit[] = [];
        for (let page = 1, pages = 1; page <= pages; page++) {
          const { data, error } = await baseQuery({
            url: `/hrm/${kind}`,
            params: { page, limit: ALL },
          });
          if (error) return { error: error as FetchBaseQueryError };
          const answer = data as Paginated<OrgUnit>;
          rows.push(...answer.data);
          pages = answer.meta.total_pages;
        }
        return { data: rows };
      },
      providesTags: ["Organization"],
    }),
    listDepartmentTree: build.query<DepartmentNode[], void>({
      query: () => "/hrm/departments/tree",
      transformResponse: dataOf<DepartmentNode[]>,
      providesTags: ["Organization"],
    }),
    getOrgChart: build.query<OrgChartPerson[], void>({
      query: () => "/hrm/org-chart",
      transformResponse: dataOf<OrgChartPerson[]>,
      providesTags: ["Organization", "Employee"],
    }),
    saveOrg: build.mutation<
      OrgUnit,
      { kind: OrgKind; id?: string; body: OrgInput }
    >({
      query: ({ kind, id, body }) => ({
        url: id ? `/hrm/${kind}/${id}` : `/hrm/${kind}`,
        method: id ? "PUT" : "POST",
        body,
      }),
      transformResponse: dataOf<OrgUnit>,
      invalidatesTags: ORG_CHANGED,
    }),
    archiveOrg: build.mutation<
      void,
      { kind: OrgKind; id: string; isRestore?: boolean }
    >({
      query: ({ kind, id, isRestore }) => ({
        url: `/hrm/${kind}/${id}/${isRestore ? "restore" : "archive"}`,
        method: "POST",
      }),
      invalidatesTags: ORG_CHANGED,
    }),
    /** Without a file, the logo goes. */
    setEntityLogo: build.mutation<void, { id: string; file: File | null }>({
      query: ({ id, file }) => ({
        url: `/hrm/legal-entities/${id}/logo`,
        method: file ? "PUT" : "DELETE",
        body: file ? fileBody(file) : undefined,
      }),
      invalidatesTags: ORG_CHANGED,
    }),

    // --- Employees -----------------------------------------------------------------

    listEmployees: build.query<Paginated<EmployeeListItem>, EmployeeListQuery>({
      query: (params) => ({ url: "/hrm/employees", params: { ...params } }),
      providesTags: ["Employee"],
    }),
    /** Saves the file itself: a file does not belong in the store. */
    exportEmployees: build.mutation<
      null,
      { filter: EmployeeFilter; columns: string[] }
    >({
      queryFn: async ({ filter, columns }, _api, _options, baseQuery) => {
        const { data, error } = await baseQuery({
          url: "/hrm/employees/export",
          params: { ...filter, columns: columns.join(",") },
          responseHandler: (response) =>
            response.ok ? response.blob() : response.json(),
          timeout: 120_000,
        });
        if (error) return { error };
        saveFile(data as Blob, `employees-${toApiDate(new Date())}.csv`);
        return { data: null };
      },
      invalidatesTags: ["AuditLog"],
    }),
    getEmployee: build.query<Employee, string>({
      query: (id) => `/hrm/employees/${id}`,
      transformResponse: dataOf<Employee>,
      providesTags: ["Employee"],
    }),
    createEmployee: build.mutation<Employee, Record<string, unknown>>({
      query: (body) => ({ url: "/hrm/employees", method: "POST", body }),
      transformResponse: dataOf<Employee>,
      invalidatesTags: [...EMPLOYEE_CHANGED, "HrmSettings"],
    }),
    updateEmployee: build.mutation<
      Employee,
      { id: string; body: Record<string, unknown> }
    >({
      query: ({ id, body }) => ({
        url: `/hrm/employees/${id}`,
        method: "PATCH",
        body,
      }),
      transformResponse: dataOf<Employee>,
      invalidatesTags: EMPLOYEE_CHANGED,
    }),
    deleteEmployee: build.mutation<void, string>({
      query: (id) => ({ url: `/hrm/employees/${id}`, method: "DELETE" }),
      // Its own page would ask for it again otherwise, and find nothing.
      invalidatesTags: (_result, error) =>
        error ? [] : ["Organization", "AuditLog"],
    }),
    /** Without a file, the photo goes. */
    setPhoto: build.mutation<void, { id: string; file: File | null }>({
      query: ({ id, file }) => ({
        url: `/hrm/employees/${id}/photo`,
        method: file ? "PUT" : "DELETE",
        body: file ? fileBody(file) : undefined,
      }),
      invalidatesTags: EMPLOYEE_CHANGED,
    }),
    /** A mutation, because each look is recorded, and nothing may be kept. */
    revealNumber: build.mutation<
      { value: string | null },
      { id: string; field: PersonalNumber }
    >({
      query: ({ id, field }) => ({
        url: `/hrm/employees/${id}/reveal`,
        method: "POST",
        body: { field },
      }),
      transformResponse: dataOf<{ value: string | null }>,
      invalidatesTags: ["AuditLog"],
    }),
    listJobHistory: build.query<JobRow[], string>({
      query: (id) => `/hrm/employees/${id}/job-history`,
      transformResponse: dataOf<JobRow[]>,
      providesTags: ["Employee"],
    }),
    changeJob: build.mutation<
      JobRow,
      { id: string; body: JobInput & { effective_from: string; note: string } }
    >({
      query: ({ id, body }) => ({
        url: `/hrm/employees/${id}/job-history`,
        method: "POST",
        body,
      }),
      transformResponse: dataOf<JobRow>,
      invalidatesTags: EMPLOYEE_CHANGED,
    }),
    cancelJob: build.mutation<void, { id: string; jobId: string }>({
      query: ({ id, jobId }) => ({
        url: `/hrm/employees/${id}/job-history/${jobId}`,
        method: "DELETE",
      }),
      invalidatesTags: EMPLOYEE_CHANGED,
    }),
    listContacts: build.query<Contact[], string>({
      query: (id) => `/hrm/employees/${id}/contacts`,
      transformResponse: dataOf<Contact[]>,
      providesTags: ["Employee"],
    }),
    saveContact: build.mutation<
      Contact,
      { id: string; contactId?: string; body: ContactInput }
    >({
      query: ({ id, contactId, body }) => ({
        url: `/hrm/employees/${id}/contacts${contactId ? `/${contactId}` : ""}`,
        method: contactId ? "PUT" : "POST",
        body,
      }),
      transformResponse: dataOf<Contact>,
      invalidatesTags: ["Employee", "AuditLog"],
    }),
    deleteContact: build.mutation<void, { id: string; contactId: string }>({
      query: ({ id, contactId }) => ({
        url: `/hrm/employees/${id}/contacts/${contactId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Employee", "AuditLog"],
    }),

    // --- Documents -----------------------------------------------------------------

    listDocuments: build.query<
      EmployeeDocument[],
      { employeeId: string; state: RecordState }
    >({
      query: ({ employeeId, state }) => ({
        url: `/hrm/employees/${employeeId}/documents`,
        params: { state },
      }),
      transformResponse: dataOf<EmployeeDocument[]>,
      providesTags: ["EmployeeDocument"],
    }),
    listVersions: build.query<EmployeeDocument[], string>({
      query: (id) => `/hrm/documents/${id}/versions`,
      transformResponse: dataOf<EmployeeDocument[]>,
      providesTags: ["EmployeeDocument"],
    }),
    addDocument: build.mutation<
      EmployeeDocument,
      { employeeId: string; body: DocumentInput }
    >({
      query: ({ employeeId, body }) => ({
        url: `/hrm/employees/${employeeId}/documents`,
        method: "POST",
        body: documentBody(body),
        timeout: 120_000,
      }),
      transformResponse: dataOf<EmployeeDocument>,
      invalidatesTags: DOCUMENT_CHANGED,
    }),
    replaceDocument: build.mutation<
      EmployeeDocument,
      { id: string; body: DocumentInput }
    >({
      query: ({ id, body }) => ({
        url: `/hrm/documents/${id}/replace`,
        method: "POST",
        body: documentBody(body),
        timeout: 120_000,
      }),
      transformResponse: dataOf<EmployeeDocument>,
      invalidatesTags: DOCUMENT_CHANGED,
    }),
    /** A mutation, because each link is recorded and works for five minutes only. */
    linkDocument: build.mutation<
      { url: string; expires_in: number },
      { id: string; use: "view" | "download" }
    >({
      query: ({ id, use }) => ({
        url: `/hrm/documents/${id}/link`,
        method: "POST",
        body: { use },
      }),
      transformResponse: dataOf<{ url: string; expires_in: number }>,
      invalidatesTags: ["AuditLog"],
    }),
    revealDocumentNumber: build.mutation<{ value: string | null }, string>({
      query: (id) => ({ url: `/hrm/documents/${id}/reveal`, method: "POST" }),
      transformResponse: dataOf<{ value: string | null }>,
      invalidatesTags: ["AuditLog"],
    }),
    archiveDocument: build.mutation<void, { id: string; isRestore?: boolean }>({
      query: ({ id, isRestore }) => ({
        url: `/hrm/documents/${id}/${isRestore ? "restore" : "archive"}`,
        method: "POST",
      }),
      invalidatesTags: DOCUMENT_CHANGED,
    }),

    // --- Settings ------------------------------------------------------------------

    getHrmSettings: build.query<HrmSettings, void>({
      query: () => "/hrm/settings",
      transformResponse: dataOf<HrmSettings>,
      providesTags: ["HrmSettings"],
    }),
    updateHrmSettings: build.mutation<HrmSettings, HrmSettingsInput>({
      query: (body) => ({ url: "/hrm/settings", method: "PUT", body }),
      transformResponse: dataOf<HrmSettings>,
      invalidatesTags: SETTINGS_CHANGED,
    }),
    listCustomFields: build.query<CustomField[], void>({
      query: () => "/hrm/custom-fields",
      transformResponse: dataOf<CustomField[]>,
      providesTags: ["HrmSettings"],
    }),
    saveCustomField: build.mutation<
      CustomField,
      { id?: string; body: Partial<CustomFieldInput> }
    >({
      query: ({ id, body }) => ({
        url: `/hrm/custom-fields${id ? `/${id}` : ""}`,
        method: id ? "PUT" : "POST",
        body,
      }),
      transformResponse: dataOf<CustomField>,
      invalidatesTags: SETTINGS_CHANGED,
    }),
    listDocumentTypes: build.query<DocumentType[], void>({
      query: () => "/hrm/document-types",
      transformResponse: dataOf<DocumentType[]>,
      providesTags: ["HrmSettings"],
    }),
    saveDocumentType: build.mutation<
      DocumentType,
      { id?: string; body: DocumentTypeInput }
    >({
      query: ({ id, body }) => ({
        url: `/hrm/document-types${id ? `/${id}` : ""}`,
        method: id ? "PUT" : "POST",
        body,
      }),
      transformResponse: dataOf<DocumentType>,
      invalidatesTags: SETTINGS_CHANGED,
    }),
    archiveSetting: build.mutation<
      void,
      {
        kind: "custom-fields" | "document-types";
        id: string;
        isRestore?: boolean;
      }
    >({
      query: ({ kind, id, isRestore }) => ({
        url: `/hrm/${kind}/${id}/${isRestore ? "restore" : "archive"}`,
        method: "POST",
      }),
      invalidatesTags: SETTINGS_CHANGED,
    }),
  }),
});

export const {
  useListOrgQuery,
  useListOrgOptionsQuery,
  useListDepartmentTreeQuery,
  useGetOrgChartQuery,
  useSaveOrgMutation,
  useArchiveOrgMutation,
  useSetEntityLogoMutation,
  useListEmployeesQuery,
  useExportEmployeesMutation,
  useGetEmployeeQuery,
  useCreateEmployeeMutation,
  useUpdateEmployeeMutation,
  useDeleteEmployeeMutation,
  useSetPhotoMutation,
  useRevealNumberMutation,
  useListJobHistoryQuery,
  useChangeJobMutation,
  useCancelJobMutation,
  useListContactsQuery,
  useSaveContactMutation,
  useDeleteContactMutation,
  useListDocumentsQuery,
  useListVersionsQuery,
  useAddDocumentMutation,
  useReplaceDocumentMutation,
  useLinkDocumentMutation,
  useRevealDocumentNumberMutation,
  useArchiveDocumentMutation,
  useGetHrmSettingsQuery,
  useUpdateHrmSettingsMutation,
  useListCustomFieldsQuery,
  useSaveCustomFieldMutation,
  useListDocumentTypesQuery,
  useSaveDocumentTypeMutation,
  useArchiveSettingMutation,
} = hrmApi;
