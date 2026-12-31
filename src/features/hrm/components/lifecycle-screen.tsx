"use client";

import type { Route } from "next";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { AvatarWithName } from "@/components/shared/avatar-with-name";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/data-table";
import {
  filterRules,
  toListQuery,
  useTableParams,
} from "@/components/shared/data-table/use-table-params";
import { DateTime } from "@/components/shared/date-time";
import { FilterBar, type FilterDef } from "@/components/shared/filter-bar";
import { NavTabs } from "@/components/shared/nav-tabs";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { RequestSheet } from "@/features/approvals/components/request-sheet";
import { useCan } from "@/hooks/use-can";
import { formatCalendarDate } from "@/lib/date";

import { useOrgOptions } from "../hooks/use-org-options";
import { useListDueQuery, useListLifecycleQuery } from "../hrm.api";
import {
  DUE_KINDS,
  LIFECYCLE_TABS,
  LIFECYCLE_TYPES,
  type DueKind,
  type DueRow,
  type LifecycleAction,
  type LifecycleStatus,
  type LifecycleTab,
  type LifecycleType,
  type PersonRef,
} from "../types/hrm.types";
import { useCancelLifecycle } from "./changes-tab";
import { employeeHref } from "./employees-screen";
import { LifecycleModal } from "./lifecycle-modal";
import { useChangeText } from "./lifecycle-status";

const DUE = {
  filters: {
    search: filterRules.search,
    department_id: filterRules.id,
    kind: filterRules.oneOf(DUE_KINDS),
  },
};
const ACTIONS = {
  filters: {
    search: filterRules.search,
    department_id: filterRules.id,
    type: filterRules.oneOf(LIFECYCLE_TYPES),
  },
  sorts: ["effective_from", "created_at"],
};

const STATUS_OF: Record<Exclude<LifecycleTab, "due">, LifecycleStatus> = {
  pending: "pending_approval",
  scheduled: "approved",
  applied: "applied",
};
/** What settles an end that comes near. */
const SETTLED_BY: Record<DueKind, LifecycleType> = {
  confirmation: "confirmation",
  contract: "contract_renewal",
};

function PersonLink({ person }: { person: PersonRef }) {
  return (
    <Button
      variant="link"
      className="h-auto justify-start p-0 text-left whitespace-normal"
      asChild
    >
      <Link href={employeeHref(person.id, "changes")}>
        <AvatarWithName
          name={person.name}
          detail={person.employee_code}
          imageUrl={person.photo_url ?? undefined}
        />
      </Link>
    </Button>
  );
}

interface FiltersProps {
  params: Pick<ReturnType<typeof useTableParams>, "setFilters"> & {
    filters: Record<string, string | undefined>;
  };
  own: FilterDef;
}

function DepartmentFilters({ params, own }: FiltersProps) {
  const t = useTranslations("hrm.lifecycle");
  const departments = useOrgOptions("departments");
  return (
    <FilterBar
      values={params.filters}
      onChange={params.setFilters}
      searchLabel={t("search")}
      filters={[
        own,
        {
          key: "department_id",
          label: t("columns.department"),
          options: departments,
        },
      ]}
    />
  );
}

/** Only people who may see the organisation can filter by department. */
function Filters({ params, own }: FiltersProps) {
  const t = useTranslations("hrm.lifecycle");
  if (useCan()("hrm.org.read")) {
    return <DepartmentFilters params={params} own={own} />;
  }
  return (
    <FilterBar
      values={params.filters}
      onChange={params.setFilters}
      searchLabel={t("search")}
      filters={[own]}
    />
  );
}

type DueTableRow = DueRow & { id: string };

function DueTab() {
  const t = useTranslations("hrm.lifecycle");
  const canRequest = useCan()("hrm.lifecycle.request");
  const params = useTableParams(DUE);
  const { page, limit } = params;
  const [starting, setStarting] = useState<DueRow | null>(null);
  const { data, isLoading, isFetching, error, refetch } = useListDueQuery(
    { page, limit, ...params.filters },
    { refetchOnMountOrArgChange: true }
  );
  const rows = useMemo(
    () =>
      data?.data.map((row) => ({
        ...row,
        // One person can have both ends.
        id: `${row.employee.id}-${row.kind}`,
      })),
    [data]
  );
  const columns = useMemo(
    (): DataTableColumn<DueTableRow>[] => [
      {
        id: "employee",
        header: t("columns.employee"),
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <PersonLink person={original.employee} />
        ),
      },
      {
        id: "department",
        header: t("columns.department"),
        cell: ({ row: { original } }) => original.department,
      },
      {
        id: "kind",
        header: t("columns.kind"),
        cell: ({ row: { original } }) => t(`kinds.${original.kind}`),
      },
      {
        id: "due_on",
        header: t("columns.due_on"),
        cell: ({ row: { original } }) => formatCalendarDate(original.due_on),
      },
      {
        id: "days_left",
        header: t("columns.days_left"),
        cell: ({ row: { original } }) =>
          original.days_left < 0 ? (
            <StatusBadge tone="destructive">
              {t("overdue", { days: -original.days_left })}
            </StatusBadge>
          ) : (
            <StatusBadge tone={original.days_left <= 7 ? "warning" : "info"}>
              {t("daysLeft", { days: original.days_left })}
            </StatusBadge>
          ),
      },
      {
        id: "start",
        header: () => null,
        enableHiding: false,
        meta: { align: "end" },
        cell: ({ row: { original } }) =>
          original.is_requested ? (
            <StatusBadge tone="neutral">{t("requested")}</StatusBadge>
          ) : canRequest ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStarting(original)}
            >
              {t(`start.${original.kind}`)}
            </Button>
          ) : null,
      },
    ],
    [canRequest, t]
  );
  return (
    <>
      <DataTable
        label={t("tabs.due")}
        columns={columns}
        data={rows}
        meta={data?.meta}
        params={params}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error}
        onRefresh={refetch}
        emptyTitle={t("empty.due")}
        toolbar={
          <Filters
            params={params}
            own={{
              key: "kind",
              label: t("columns.kind"),
              options: DUE_KINDS.map((value) => ({
                value,
                label: t(`kinds.${value}`),
              })),
            }}
          />
        }
      />
      {starting ? (
        <LifecycleModal
          employeeId={starting.employee.id}
          type={SETTLED_BY[starting.kind]}
          onClose={() => setStarting(null)}
        />
      ) : null}
    </>
  );
}

function ActionsTab({ tab }: { tab: Exclude<LifecycleTab, "due"> }) {
  const t = useTranslations("hrm.lifecycle");
  const params = useTableParams(ACTIONS);
  const textOf = useChangeText();
  const { askToCancel, dialog } = useCancelLifecycle();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, isLoading, isFetching, error, refetch } = useListLifecycleQuery(
    { ...toListQuery(params), ...params.filters, status: STATUS_OF[tab] },
    { refetchOnMountOrArgChange: true }
  );
  // The words change with the language only, but the function is new each time.
  const columns: DataTableColumn<LifecycleAction>[] = [
    {
      id: "employee",
      header: t("columns.employee"),
      enableHiding: false,
      cell: ({ row: { original } }) => (
        <PersonLink person={original.employee} />
      ),
    },
    {
      id: "type",
      header: t("columns.type"),
      cell: ({ row: { original } }) => t(`types.${original.type}`),
    },
    {
      id: "change",
      header: t("columns.change"),
      cell: ({ row: { original } }) =>
        // A confirmation may leave everything else as it is.
        original.changes.length === 0 ? (
          "–"
        ) : (
          <ul className="space-y-0.5 whitespace-normal">
            {original.changes.map(textOf).map(({ label, value }) => (
              <li key={label}>
                <span className="text-muted-foreground">{label}:</span> {value}
              </li>
            ))}
          </ul>
        ),
    },
    {
      id: "effective_from",
      header: t("columns.effective_from"),
      enableSorting: true,
      cell: ({ row: { original } }) => (
        <span className="flex flex-wrap items-center gap-1.5">
          {formatCalendarDate(original.effective_from)}
          {original.is_back_dated ? (
            <StatusBadge tone="warning">{t("backDatedShort")}</StatusBadge>
          ) : null}
          {original.problem ? (
            <StatusBadge tone="destructive">{t("notApplied")}</StatusBadge>
          ) : null}
        </span>
      ),
    },
    {
      id: "created_by",
      header: t("columns.requestedBy"),
      cell: ({ row: { original } }) => original.created_by ?? "–",
    },
    ...(tab === "applied"
      ? [
          {
            id: "applied_at",
            header: t("columns.applied_at"),
            cell: ({ row: { original } }) =>
              original.applied_at ? (
                <DateTime value={original.applied_at} format="date" />
              ) : (
                "–"
              ),
          } satisfies DataTableColumn<LifecycleAction>,
        ]
      : []),
  ];
  return (
    <>
      <DataTable
        label={t(`tabs.${tab}`)}
        columns={columns}
        data={data?.data}
        meta={data?.meta}
        params={params}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error}
        onRefresh={refetch}
        emptyTitle={t(`empty.${tab}`)}
        rowActions={[
          {
            label: t("view"),
            isHidden: (row) => row.approval_request_id === null,
            onSelect: (row) => setOpenId(row.approval_request_id),
          },
          {
            label: t("cancel"),
            isDestructive: true,
            isHidden: (row) => !row.can_cancel,
            onSelect: (row) => askToCancel(row.id),
          },
        ]}
        toolbar={
          <Filters
            params={params}
            own={{
              key: "type",
              label: t("columns.type"),
              options: LIFECYCLE_TYPES.map((value) => ({
                value,
                label: t(`types.${value}`),
              })),
            }}
          />
        }
      />
      {openId ? (
        <RequestSheet requestId={openId} onClose={() => setOpenId(null)} />
      ) : null}
      {dialog}
    </>
  );
}

export function LifecycleScreen({ tab }: { tab: LifecycleTab }) {
  const t = useTranslations("hrm.lifecycle.tabs");
  const tp = useTranslations("pages.lifecycle");
  return (
    <>
      <PageHeader title={tp("title")} description={tp("description")} />
      <NavTabs
        label={t("label")}
        tabs={LIFECYCLE_TABS.map((name) => ({
          href: `/app/hrm/lifecycle/${name}` as Route,
          label: t(name),
        }))}
      />
      {tab === "due" ? <DueTab /> : <ActionsTab key={tab} tab={tab} />}
    </>
  );
}
