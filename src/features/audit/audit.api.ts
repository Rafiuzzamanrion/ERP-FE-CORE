import { baseApi } from "@/redux/base-api";
import type { Paginated } from "@/types/api";

import type { AuditLog, AuditLogListQuery } from "./types/audit.types";

export const auditApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listAuditLogs: build.query<Paginated<AuditLog>, AuditLogListQuery>({
      query: (params) => ({ url: "/audit-logs", params }),
      providesTags: ["AuditLog"],
    }),
    listPlatformAuditLogs: build.query<Paginated<AuditLog>, AuditLogListQuery>({
      query: (params) => ({ url: "/platform/audit-logs", params }),
      providesTags: ["AuditLog"],
    }),
  }),
});

export const { useListAuditLogsQuery, useListPlatformAuditLogsQuery } =
  auditApi;
