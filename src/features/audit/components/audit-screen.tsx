"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { LuDownload } from "react-icons/lu";

import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/data-table";
import {
  toListQuery,
  useTableParams,
} from "@/components/shared/data-table/use-table-params";
import { DateTime, useViewerTimezone } from "@/components/shared/date-time";
import { FilterBar } from "@/components/shared/filter-bar";
import { LoadingButton } from "@/components/shared/loading-button";
import { PageHeader } from "@/components/shared/page-header";
import { useApiAction } from "@/hooks/use-api-action";
import { useCan } from "@/hooks/use-can";
import { useLabel } from "@/hooks/use-label";
import { startOfDay } from "@/lib/date";

import messages from "../../../../messages/en.json";
import {
  useExportAuditLogsMutation,
  useListAuditLogsQuery,
} from "../audit.api";
import type { AuditArea, AuditLog } from "../types/audit.types";
import { isSignInEvent, SIGN_IN_PREFIX } from "../utils/sign-in";
import { AuditDetailSheet } from "./audit-detail-sheet";

/** The codes that can be chosen are those that have a text. */
const ACTIONS = Object.keys(messages.labels.auditActions);
const ENTITIES = Object.keys(messages.labels.entities);

/** Codes have the form module.resource.action. Only the action may hold "_". */
const toCode = (key: string) => key.replace("_", ".").replace("_", ".");

const isPlatformOnly = (key: string) => key.startsWith("platform_");

/** The log of the current company, or of all companies in the platform area. */
export function AuditScreen({ area }: { area: AuditArea }) {
  const t = useTranslations("audit");
  const tp = useTranslations(
    area === "platform" ? "pages.platformAudit" : "pages.audit"
  );
  const label = useLabel();
  const timezone = useViewerTimezone();
  const canExport = useCan()(
    area === "platform" ? "platform.audit.export" : "audit.log.export"
  );
  const params = useTableParams();
  const { search, action, entity_type, from, to } = params.filters;
  const { page, limit, sort } = toListQuery(params);
  const filter = {
    search,
    action,
    entity_type,
    created_from: from && startOfDay(from, timezone),
    // The chosen day belongs to the range, and the API leaves the end out.
    created_to: to && startOfDay(to, timezone, 1),
    sort,
  };
  const list = useListAuditLogsQuery({
    area,
    query: { ...filter, page, limit },
  });
  const [exportLogs, { isLoading: isExporting }] = useExportAuditLogsMutation();
  const act = useApiAction();
  const [opened, setOpened] = useState<AuditLog | null>(null);

  const columns = useMemo(
    (): DataTableColumn<AuditLog>[] => [
      {
        id: "created_at",
        header: t("columns.time"),
        enableSorting: true,
        cell: ({ row: { original } }) => (
          <DateTime value={original.created_at} />
        ),
      },
      {
        id: "actor",
        header: t("columns.actor"),
        cell: ({ row: { original } }) => (
          <div className="space-y-0.5">
            <p>
              {original.actor_name ??
                t(isSignInEvent(original.action) ? "notSignedIn" : "system")}
            </p>
            {original.actor_email ? (
              <p className="text-xs text-muted-foreground">
                {original.actor_email}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: "action",
        header: t("columns.action"),
        cell: ({ row: { original } }) => label("auditActions", original.action),
      },
      {
        id: "entity_type",
        header: t("columns.entity"),
        cell: ({ row: { original } }) => (
          <div className="space-y-0.5">
            <p>{label("entities", original.entity_type)}</p>
            {original.entity_email ? (
              <p className="text-xs text-muted-foreground">
                {original.entity_email}
              </p>
            ) : null}
          </div>
        ),
      },
      ...(area === "platform"
        ? [
            {
              id: "tenant",
              header: t("columns.tenant"),
              cell: ({ row: { original } }) => original.tenant_name ?? "–",
            } satisfies DataTableColumn<AuditLog>,
          ]
        : []),
    ],
    [area, label, t]
  );

  return (
    <>
      <PageHeader
        title={tp("title")}
        description={tp("description")}
        actions={
          canExport ? (
            <LoadingButton
              variant="outline"
              isLoading={isExporting}
              onClick={() =>
                void act(exportLogs({ area, filter }), t("exported"))
              }
            >
              {isExporting ? null : <LuDownload aria-hidden />}
              {t("export")}
            </LoadingButton>
          ) : null
        }
      />
      <DataTable
        label={tp("title")}
        columns={columns}
        data={list.data?.data}
        meta={list.data?.meta}
        params={params}
        isLoading={list.isLoading}
        isFetching={list.isFetching}
        isError={list.isError}
        onRefresh={list.refetch}
        rowActions={[{ label: t("details"), onSelect: setOpened }]}
        toolbar={
          <FilterBar
            values={params.filters}
            onChange={params.setFilters}
            searchLabel={t("search")}
            filters={[
              {
                key: "action",
                label: t("columns.action"),
                options: [
                  { value: SIGN_IN_PREFIX, label: t("allSignIns") },
                  ...ACTIONS.filter(
                    (key) => area === "platform" || !isPlatformOnly(key)
                  ).map((key) => ({
                    value: toCode(key),
                    label: label("auditActions", key),
                  })),
                ],
              },
              {
                key: "entity_type",
                label: t("columns.entity"),
                options: ENTITIES.map((value) => ({
                  value,
                  label: label("entities", value),
                })),
              },
              { key: "from", label: t("from") },
              { key: "to", label: t("to") },
            ]}
          />
        }
      />
      {opened ? (
        <AuditDetailSheet
          area={area}
          log={opened}
          onClose={() => setOpened(null)}
        />
      ) : null}
    </>
  );
}
