"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMemo } from "react";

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
import { FilterBar } from "@/components/shared/filter-bar";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";

import { useListPlansQuery, useListTenantsQuery } from "../tenants.api";
import type { TenantListItem } from "../types/tenants.types";
import { TenantStatusBadge } from "./tenant-badges";

const STATUSES = ["active", "suspended"] as const;
const KNOWN = {
  filters: {
    search: filterRules.search,
    status: filterRules.oneOf(STATUSES),
    plan: filterRules.code,
  },
  sorts: ["name", "created_at"],
};

export function TenantsScreen() {
  const t = useTranslations("tenants");
  const tp = useTranslations("pages.tenants");
  const router = useRouter();
  const params = useTableParams(KNOWN);
  const { search, status, plan } = params.filters;
  const list = useListTenantsQuery({
    ...toListQuery(params),
    search,
    status,
    plan,
  });
  const { data: plans = [] } = useListPlansQuery();

  const columns = useMemo(
    (): DataTableColumn<TenantListItem>[] => [
      {
        id: "name",
        header: t("columns.name"),
        enableSorting: true,
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <Button variant="link" className="h-auto p-0" asChild>
            <Link href={`/platform/tenants/${original.id}`}>
              {original.name}
            </Link>
          </Button>
        ),
      },
      {
        id: "status",
        header: t("columns.status"),
        cell: ({ row: { original } }) => (
          <TenantStatusBadge status={original.status} />
        ),
      },
      {
        id: "plan",
        header: t("columns.plan"),
        cell: ({ row: { original } }) => original.plan.name,
      },
      {
        id: "created_at",
        header: t("columns.created"),
        enableSorting: true,
        cell: ({ row: { original } }) => (
          <DateTime value={original.created_at} format="date" />
        ),
      },
    ],
    [t]
  );

  return (
    <>
      <PageHeader title={tp("title")} description={tp("description")} />
      <DataTable
        label={tp("title")}
        columns={columns}
        data={list.data?.data}
        meta={list.data?.meta}
        params={params}
        isLoading={list.isLoading}
        isFetching={list.isFetching}
        error={list.error}
        onRefresh={list.refetch}
        rowActions={[
          {
            label: t("open"),
            onSelect: ({ id }) => router.push(`/platform/tenants/${id}`),
          },
        ]}
        toolbar={
          <FilterBar
            values={params.filters}
            onChange={params.setFilters}
            searchLabel={t("search")}
            filters={[
              {
                key: "status",
                label: t("columns.status"),
                options: STATUSES.map((value) => ({
                  value,
                  label: t(`statuses.${value}`),
                })),
              },
              {
                key: "plan",
                label: t("columns.plan"),
                options: plans.map(({ code, name }) => ({
                  value: code,
                  label: name,
                })),
              },
            ]}
          />
        }
      />
    </>
  );
}
