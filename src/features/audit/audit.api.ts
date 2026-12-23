import { toApiDate } from "@/lib/date";
import { saveFile } from "@/lib/save-file";
import { baseApi } from "@/redux/base-api";
import type { Paginated } from "@/types/api";

import type {
  AuditArea,
  AuditLog,
  AuditLogFilter,
  AuditLogListQuery,
} from "./types/audit.types";

const URLS: Record<AuditArea, string> = {
  tenant: "/audit-logs",
  platform: "/platform/audit-logs",
};

export const auditApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listAuditLogs: build.query<
      Paginated<AuditLog>,
      { area: AuditArea; query: AuditLogListQuery }
    >({
      query: ({ area, query }) => ({ url: URLS[area], params: { ...query } }),
      providesTags: ["AuditLog"],
    }),
    /** Saves the file itself: a file does not belong in the store. */
    exportAuditLogs: build.mutation<
      null,
      { area: AuditArea; filter: AuditLogFilter }
    >({
      queryFn: async ({ area, filter }, _api, _options, baseQuery) => {
        const { data, error } = await baseQuery({
          url: `${URLS[area]}/export`,
          params: { ...filter },
          responseHandler: (response) =>
            response.ok ? response.blob() : response.json(),
          // The answer can take longer than a page does.
          timeout: 120_000,
        });
        if (error) return { error };
        saveFile(data as Blob, `audit-log-${toApiDate(new Date())}.xlsx`);
        return { data: null };
      },
    }),
  }),
});

export const { useListAuditLogsQuery, useExportAuditLogsMutation } = auditApi;
