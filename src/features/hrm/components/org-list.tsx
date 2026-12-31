"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { AvatarWithName } from "@/components/shared/avatar-with-name";
import { Code } from "@/components/shared/code";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/data-table";
import {
  filterRules,
  toListQuery,
  useTableParams,
} from "@/components/shared/data-table/use-table-params";
import { FilterBar } from "@/components/shared/filter-bar";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { OrgTree, type OrgTreeNode } from "@/components/shared/org-tree";
import { RowMenu, type RowAction } from "@/components/shared/row-menu";
import { StatusBadge } from "@/components/shared/status-badge";
import { useConfirm } from "@/components/shared/use-confirm";
import { Badge } from "@/components/ui/badge";
import { useApiAction } from "@/hooks/use-api-action";
import { useCan } from "@/hooks/use-can";
import { formatMoney } from "@/lib/money";

import { useInUseText } from "../hooks/use-in-use-text";
import {
  useArchiveOrgMutation,
  useClearEntityNumberMutation,
  useListDepartmentTreeQuery,
  useListOrgOptionsQuery,
  useListOrgQuery,
} from "../hrm.api";
import { hasField } from "../schemas/organization.schema";
import { RECORD_STATES, type OrgKind, type OrgUnit } from "../types/hrm.types";
import { MoveDepartmentModal } from "./move-department-modal";
import { OrgUnitModal } from "./org-unit-modal";

/** What the lists of the organisation understand in their address. */
export const ORG_PARAMS = {
  filters: {
    search: filterRules.search,
    state: filterRules.oneOf(RECORD_STATES),
  },
  sorts: ["name", "code", "rank"],
};

/** What somebody can do with a record, and the dialogs for it. */
function useOrgActions(kind: OrgKind) {
  const t = useTranslations("hrm");
  const canManage = useCan()("hrm.org.manage");
  const act = useApiAction();
  const inUse = useInUseText();
  const { ask, dialog } = useConfirm();
  const [archive] = useArchiveOrgMutation();
  const canSeeNumbers = useCan()("hrm.employee.sensitive.read");
  const [clearNumber] = useClearEntityNumberMutation();
  const [editing, setEditing] = useState<OrgUnit | null>(null);

  const actions: RowAction<OrgUnit>[] = canManage
    ? [
        {
          label: t("edit"),
          onSelect: setEditing,
          isHidden: (row) => row.archived_at !== null,
        },
        ...(["tin", "bin"] as const).map((field): RowAction<OrgUnit> => {
          const label = t(`org.fields.${field}`);
          return {
            label: t("clearNumber.of", { label }),
            isDestructive: true,
            isHidden: (row) => !canSeeNumbers || !row[field],
            onSelect: ({ id }) =>
              ask({
                title: t("clearNumber.title", { label }),
                description: t("clearNumber.description"),
                confirmLabel: t("clearNumber.confirm"),
                isDestructive: true,
                run: () =>
                  act(
                    clearNumber({ id, field }),
                    t("clearNumber.done", { label })
                  ),
              }),
          };
        }),
        {
          label: t("archive"),
          isDestructive: true,
          isHidden: (row) => row.archived_at !== null,
          onSelect: ({ id, name }) =>
            ask({
              title: t("org.archiveTitle", { name }),
              description: t("org.archiveHint"),
              confirmLabel: t("archive"),
              isDestructive: true,
              run: () =>
                act(
                  archive({ kind, id }),
                  t("org.archivedDone", { name }),
                  inUse(name)
                ),
            }),
        },
        {
          label: t("restore"),
          isHidden: (row) => row.archived_at === null,
          onSelect: ({ id, name }) =>
            void act(
              archive({ kind, id, isRestore: true }),
              t("org.restoredDone", { name })
            ),
        },
      ]
    : [];

  return {
    actions,
    dialogs: (
      <>
        {editing ? (
          <OrgUnitModal
            kind={kind}
            row={editing}
            onClose={() => setEditing(null)}
          />
        ) : null}
        {dialog}
      </>
    ),
  };
}

function useOrgColumns(kind: OrgKind) {
  const t = useTranslations("hrm");
  return useMemo((): DataTableColumn<OrgUnit>[] => {
    const has = (name: string) => hasField(kind, name);
    const columns: (DataTableColumn<OrgUnit> | false)[] = [
      {
        id: "name",
        header: t("org.fields.name"),
        enableSorting: true,
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <span className="flex items-center gap-2 font-medium">
            {kind === "legal-entities" ? (
              <AvatarWithName
                name={original.name}
                detail={original.short_name ?? undefined}
                imageUrl={original.logo_url ?? undefined}
              />
            ) : (
              original.name
            )}
            {original.is_default ? (
              <Badge variant="outline">{t("org.default")}</Badge>
            ) : null}
            {original.archived_at ? (
              <StatusBadge tone="neutral">{t("archived")}</StatusBadge>
            ) : null}
          </span>
        ),
      },
      has("code") && {
        id: "code",
        header: t("org.fields.code"),
        enableSorting: true,
        cell: ({ row: { original } }) => <Code>{original.code ?? null}</Code>,
      },
      has("tin") && {
        id: "tin",
        header: t("org.fields.tin"),
        cell: ({ row: { original } }) => <Code>{original.tin ?? null}</Code>,
      },
      has("bin") && {
        id: "bin",
        header: t("org.fields.bin"),
        cell: ({ row: { original } }) => <Code>{original.bin ?? null}</Code>,
      },
      has("legal_entity_id") && {
        id: "legal_entity",
        header: t("org.fields.legal_entity_id"),
        cell: ({ row: { original } }) => original.legal_entity?.name ?? "–",
      },
      has("parent_id") && {
        id: "parent",
        header: t("org.fields.parent_id"),
        cell: ({ row: { original } }) => original.parent?.name ?? "–",
      },
      has("head_employee_id") && {
        id: "head",
        header: t("org.fields.head_employee_id"),
        cell: ({ row: { original } }) => original.head?.name ?? "–",
      },
      has("grade_id") && {
        id: "grade",
        header: t("org.fields.grade_id"),
        cell: ({ row: { original } }) => original.grade?.name ?? "–",
      },
      has("rank") && {
        id: "rank",
        header: t("org.fields.rank"),
        meta: { align: "end" },
        enableSorting: true,
        cell: ({ row: { original } }) => original.rank,
      },
      has("salary_min") && {
        id: "salary",
        header: t("org.fields.salary"),
        meta: { align: "end" },
        cell: ({ row: { original } }) =>
          [original.salary_min, original.salary_max]
            .filter((amount) => typeof amount === "number")
            .map((amount) => formatMoney(amount, "BDT", 0))
            .join(" – ") || "–",
      },
      {
        id: "employee_count",
        header: t("org.employees"),
        meta: { align: "end" },
        cell: ({ row: { original } }) => original.employee_count,
      },
    ];
    return columns.filter((column) => column !== false);
  }, [kind, t]);
}

function useStateFilter() {
  const t = useTranslations("hrm");
  return {
    key: "state",
    label: t("status"),
    // In use is what you get without a choice.
    options: RECORD_STATES.filter((state) => state !== "active").map(
      (value) => ({ value, label: t(`states.${value}`) })
    ),
    allLabel: t("states.active"),
  };
}

/** A list of one kind of record. */
export function OrgTable({ kind }: { kind: OrgKind }) {
  const t = useTranslations("hrm");
  const params = useTableParams(ORG_PARAMS);
  const { search, state } = params.filters;
  const list = useListOrgQuery({
    kind,
    query: {
      ...toListQuery(params),
      search,
      state,
    },
  });
  const columns = useOrgColumns(kind);
  const stateFilter = useStateFilter();
  const { actions, dialogs } = useOrgActions(kind);
  return (
    <>
      <DataTable
        label={t(`kinds.${kind}.tab`)}
        columns={columns}
        data={list.data?.data}
        meta={list.data?.meta}
        params={params}
        isLoading={list.isLoading}
        isFetching={list.isFetching}
        error={list.error}
        onRefresh={list.refetch}
        rowActions={actions}
        toolbar={
          <FilterBar
            values={params.filters}
            onChange={params.setFilters}
            searchLabel={t(
              hasField(kind, "code") ? "org.searchCode" : "org.search"
            )}
            filters={[stateFilter]}
          />
        }
      />
      {dialogs}
    </>
  );
}

interface TreeNode extends OrgTreeNode {
  count: number;
}

/** Departments in use, below each other. Archived ones are in the plain list. */
export function DepartmentTree() {
  const t = useTranslations("hrm");
  const params = useTableParams(ORG_PARAMS);
  const stateFilter = useStateFilter();
  const tree = useListDepartmentTreeQuery();
  // The tree is short. The dialogs need the whole records.
  const rows = useListOrgOptionsQuery("departments");
  const { actions, dialogs } = useOrgActions("departments");
  const canManage = useCan()("hrm.org.manage");
  const [moving, setMoving] = useState<OrgUnit | null>(null);
  const [edit, ...others] = actions;
  const menu = edit
    ? [edit, { label: t("org.moveUnder"), onSelect: setMoving }, ...others]
    : [];

  if (tree.isLoading) return <LoadingSkeleton surface="page" />;
  if (!tree.data)
    return <ErrorState error={tree.error} onRetry={tree.refetch} />;

  const nodes = tree.data.map(
    ({ id, parent_id, name, code, head, employee_count }): TreeNode => ({
      id,
      parentId: parent_id,
      name,
      detail: [code, head?.name].filter(Boolean).join(" · "),
      count: employee_count,
    })
  );
  return (
    <>
      <OrgTree
        label={t("kinds.departments.tab")}
        nodes={nodes}
        searchLabel={t("org.searchCode")}
        toolbar={
          <FilterBar
            hasSearch={false}
            values={params.filters}
            onChange={params.setFilters}
            filters={[stateFilter]}
          />
        }
        renderNode={(node) => (
          <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 py-1.5">
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold">
                {node.name}
              </span>
              <span className="block text-xs text-muted-foreground">
                {node.detail}
              </span>
            </span>
            <Badge variant="secondary">
              {t("org.people", { count: node.count })}
            </Badge>
          </span>
        )}
        renderActions={(node) => {
          const row = rows.data?.find(({ id }) => id === node.id);
          return canManage && row ? (
            <RowMenu
              row={row}
              actions={menu}
              label={t("org.menuOf", { name: node.name })}
            />
          ) : null;
        }}
      />
      {moving ? (
        <MoveDepartmentModal
          row={moving}
          nodes={tree.data}
          onClose={() => setMoving(null)}
        />
      ) : null}
      {dialogs}
    </>
  );
}
