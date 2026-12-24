"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/data-table";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { Money } from "@/components/shared/money";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { useCan } from "@/hooks/use-can";
import { useLabel } from "@/hooks/use-label";

import { useListPlansQuery } from "../tenants.api";
import type { Plan } from "../types/tenants.types";
import { PlanModal } from "./plan-modal";

type PlanRow = Plan & { id: string };

/** There are only a few plans, so the API sends them all at once. */
export function PlansScreen() {
  const t = useTranslations("plans");
  const tp = useTranslations("pages.plans");
  const label = useLabel();
  const canManage = useCan()("platform.plan.manage");
  const params = useTableParams();
  const { data, isLoading, isFetching, isError, refetch } = useListPlansQuery();
  const [editing, setEditing] = useState<Plan | null>(null);
  const rows = useMemo(
    () => data?.map((plan) => ({ ...plan, id: plan.code })),
    [data]
  );

  const columns = useMemo(
    (): DataTableColumn<PlanRow>[] => [
      {
        id: "name",
        header: t("columns.name"),
        cell: ({ row: { original } }) => (
          <span className="font-medium">{original.name}</span>
        ),
      },
      {
        id: "price",
        header: t("columns.price"),
        meta: { align: "end" },
        cell: ({ row: { original } }) =>
          original.price_minor === null ? (
            t("noPrice")
          ) : (
            <Money amount={original.price_minor} currency={original.currency} />
          ),
      },
      {
        id: "period",
        header: t("columns.period"),
        cell: ({ row: { original } }) =>
          t("days", { count: original.period_days }),
      },
      {
        id: "max_users",
        header: t("columns.maxUsers"),
        meta: { align: "end" },
        cell: ({ row: { original } }) =>
          original.max_users === null ? t("noLimit") : original.max_users,
      },
      {
        id: "modules",
        header: t("columns.modules"),
        cell: ({ row: { original } }) => (
          <div className="flex flex-wrap gap-1">
            {original.module_codes.map((code) => (
              <Badge key={code} variant="outline">
                {label("modules", code)}
              </Badge>
            ))}
          </div>
        ),
      },
    ],
    [label, t]
  );

  return (
    <>
      <PageHeader title={tp("title")} description={tp("description")} />
      <DataTable
        label={tp("title")}
        columns={columns}
        data={rows}
        meta={undefined}
        params={params}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        onRefresh={refetch}
        rowActions={
          canManage ? [{ label: t("edit"), onSelect: setEditing }] : undefined
        }
      />
      {editing ? (
        <PlanModal plan={editing} onClose={() => setEditing(null)} />
      ) : null}
    </>
  );
}
