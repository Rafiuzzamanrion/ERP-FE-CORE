"use client";

import type { Route } from "next";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { LuInfo } from "react-icons/lu";

import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/data-table";
import {
  filterRules,
  useTableParams,
} from "@/components/shared/data-table/use-table-params";
import { DateTime } from "@/components/shared/date-time";
import { FilterBar } from "@/components/shared/filter-bar";
import { NavTabs } from "@/components/shared/nav-tabs";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { useSession } from "@/components/providers/session-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useLabel } from "@/hooks/use-label";
import { formatCalendarDate } from "@/lib/date";

import {
  useCountTasksQuery,
  useListDelegationsQuery,
  useListRequestsQuery,
  useListTasksQuery,
} from "../approvals.api";
import {
  REQUEST_STATUSES,
  type ApprovalRequest,
  type ApprovalTab,
  type ApprovalTask,
} from "../types/approvals.types";
import { DelegationsTab } from "./delegations-tab";
import { RequestSheet } from "./request-sheet";
import { RequestStatusBadge } from "./request-status";

const WAITING = { filters: { search: filterRules.search } };
const REQUESTED = {
  filters: {
    search: filterRules.search,
    status: filterRules.oneOf(REQUEST_STATUSES),
  },
};

/** What both lists show of a request. `T` is a row of the list. */
function useRequestColumns<T extends { id: string }>(
  requestOf: (row: T) => ApprovalRequest,
  onOpen: (requestId: string) => void
) {
  const t = useTranslations("approvals");
  const label = useLabel();
  return useMemo(() => {
    const summary: DataTableColumn<T> = {
      id: "summary",
      header: t("columns.summary"),
      enableHiding: false,
      cell: ({ row }) => {
        const request = requestOf(row.original);
        return (
          <Button
            variant="link"
            className="h-auto justify-start p-0 text-left whitespace-normal"
            onClick={() => onOpen(request.id)}
          >
            {request.summary}
          </Button>
        );
      },
    };
    const type: DataTableColumn<T> = {
      id: "type",
      header: t("columns.type"),
      cell: ({ row }) => {
        const { subject_type, subject_name } = requestOf(row.original);
        return label("subjects", subject_type, subject_name);
      },
    };
    const step: DataTableColumn<T> = {
      id: "step",
      header: t("columns.step"),
      cell: ({ row }) => {
        const { current_position, step_count } = requestOf(row.original);
        return t("stepOf", { step: current_position, total: step_count });
      },
    };
    return { summary, type, step };
  }, [label, onOpen, requestOf, t]);
}

const requestOfTask = (task: ApprovalTask) => task.request;
const itself = (request: ApprovalRequest) => request;

function WaitingTab({ onOpen }: { onOpen: (id: string) => void }) {
  const t = useTranslations("approvals");
  const params = useTableParams(WAITING);
  const { page, limit } = params;
  const { data, isLoading, isFetching, error, refetch } = useListTasksQuery({
    page,
    limit,
    ...params.filters,
  });
  const { summary, type, step } = useRequestColumns(requestOfTask, onOpen);
  const columns = useMemo(
    (): DataTableColumn<ApprovalTask>[] => [
      summary,
      type,
      {
        id: "requested_by",
        header: t("columns.requestedBy"),
        cell: ({ row: { original } }) => original.request.requested_by.name,
      },
      step,
      {
        id: "since",
        header: t("columns.since"),
        cell: ({ row: { original } }) => (
          <DateTime value={original.created_at} format="relative" />
        ),
      },
      {
        id: "notes",
        header: () => null,
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <span className="flex flex-wrap gap-1.5">
            {original.on_behalf_of ? (
              <StatusBadge tone="info">
                {t("onBehalf", { name: original.on_behalf_of.name })}
              </StatusBadge>
            ) : null}
            {original.is_escalated ? (
              <StatusBadge tone="warning">{t("escalated")}</StatusBadge>
            ) : null}
          </span>
        ),
      },
    ],
    [step, summary, t, type]
  );
  return (
    <DataTable
      label={t("tabs.waiting")}
      columns={columns}
      data={data?.data}
      meta={data?.meta}
      params={params}
      isLoading={isLoading}
      isFetching={isFetching}
      error={error}
      onRefresh={refetch}
      emptyTitle={t("emptyWaiting")}
      emptyDescription={t("emptyWaitingHint")}
      toolbar={
        <FilterBar
          values={params.filters}
          onChange={params.setFilters}
          searchLabel={t("search")}
        />
      }
    />
  );
}

function RequestedTab({ onOpen }: { onOpen: (id: string) => void }) {
  const t = useTranslations("approvals");
  const params = useTableParams(REQUESTED);
  const { page, limit } = params;
  const { data, isLoading, isFetching, error, refetch } = useListRequestsQuery({
    page,
    limit,
    ...params.filters,
  });
  const { summary, type, step } = useRequestColumns(itself, onOpen);
  const columns = useMemo(
    (): DataTableColumn<ApprovalRequest>[] => [
      summary,
      type,
      {
        id: "status",
        header: t("columns.status"),
        cell: ({ row: { original } }) => (
          <RequestStatusBadge status={original.status} />
        ),
      },
      step,
      {
        id: "created_at",
        header: t("columns.requestedAt"),
        cell: ({ row: { original } }) => (
          <DateTime value={original.created_at} format="date" />
        ),
      },
    ],
    [step, summary, t, type]
  );
  return (
    <DataTable
      label={t("tabs.requested")}
      columns={columns}
      data={data?.data}
      meta={data?.meta}
      params={params}
      isLoading={isLoading}
      isFetching={isFetching}
      error={error}
      onRefresh={refetch}
      emptyTitle={t("emptyRequested")}
      emptyDescription={t("emptyRequestedHint")}
      toolbar={
        <FilterBar
          values={params.filters}
          onChange={params.setFilters}
          searchLabel={t("search")}
          filters={[
            {
              key: "status",
              label: t("columns.status"),
              options: REQUEST_STATUSES.map((value) => ({
                value,
                label: t(`status.${value}`),
              })),
            },
          ]}
        />
      }
    />
  );
}

/** Says for whom this person approves today. */
function DelegateBanner() {
  const t = useTranslations("approvals.delegation");
  const { user } = useSession();
  const { data = [] } = useListDelegationsQuery();
  return data
    .filter(({ is_active, delegate }) => is_active && delegate.id === user?.id)
    .map((row) => (
      <Alert key={row.id} variant="info">
        <LuInfo aria-hidden />
        <AlertDescription>
          {t("banner", {
            name: row.user.name,
            date: formatCalendarDate(row.ends_on),
          })}
        </AlertDescription>
      </Alert>
    ));
}

export function ApprovalsScreen({ tab }: { tab?: ApprovalTab }) {
  const t = useTranslations("approvals.tabs");
  const tp = useTranslations("pages.approvals");
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: count } = useCountTasksQuery();
  return (
    <>
      <PageHeader title={tp("title")} description={tp("description")} />
      <DelegateBanner />
      <NavTabs
        label={t("label")}
        tabs={[
          { href: "/app/approvals", label: t("waiting"), count },
          {
            href: "/app/approvals/requested" as Route,
            label: t("requested"),
          },
          {
            href: "/app/approvals/delegations" as Route,
            label: t("delegations"),
          },
        ]}
      />
      {tab === "delegations" ? (
        <DelegationsTab />
      ) : tab === "requested" ? (
        <RequestedTab onOpen={setOpenId} />
      ) : (
        <WaitingTab onOpen={setOpenId} />
      )}
      {openId ? (
        <RequestSheet requestId={openId} onClose={() => setOpenId(null)} />
      ) : null}
    </>
  );
}
