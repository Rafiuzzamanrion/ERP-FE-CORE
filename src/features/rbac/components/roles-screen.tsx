"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { LuPlus } from "react-icons/lu";

import {
  DataTable,
  type DataTableColumn,
  type RowAction,
} from "@/components/shared/data-table/data-table";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { PageHeader } from "@/components/shared/page-header";
import { useConfirm } from "@/components/shared/use-confirm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApiAction } from "@/hooks/use-api-action";
import { useCan } from "@/hooks/use-can";
import { toast } from "@/lib/toast";

import { useDeleteRoleMutation, useListRolesQuery } from "../rbac.api";
import type { Role } from "../types/rbac.types";

/** A company has a handful of roles, so the API sends them all at once. */
export function RolesScreen() {
  const t = useTranslations("roles");
  const tp = useTranslations("pages.roles");
  const router = useRouter();
  const canManage = useCan()("rbac.role.manage");
  const params = useTableParams();
  const { data, isLoading, isFetching, isError, refetch } = useListRolesQuery();
  const [remove] = useDeleteRoleMutation();
  const { ask, dialog } = useConfirm();
  const act = useApiAction();

  const columns = useMemo(
    (): DataTableColumn<Role>[] => [
      {
        id: "name",
        header: t("columns.name"),
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <div className="min-w-48 space-y-0.5 whitespace-normal">
            <Button variant="link" className="h-auto p-0" asChild>
              <Link href={`/app/settings/roles/${original.id}`}>
                {original.name}
              </Link>
            </Button>
            {original.description ? (
              <p className="text-xs text-muted-foreground">
                {original.description}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: "type",
        header: t("columns.type"),
        cell: ({ row: { original } }) => (
          <Badge variant={original.is_system ? "secondary" : "outline"}>
            {t(original.is_system ? "system" : "custom")}
          </Badge>
        ),
      },
      {
        id: "members",
        header: t("columns.members"),
        cell: ({ row: { original } }) => (
          <span className="tabular-nums">{original.member_count}</span>
        ),
      },
      {
        id: "two_factor",
        header: t("columns.twoFactor"),
        cell: ({ row: { original } }) =>
          t(original.requires_two_factor ? "required" : "optional"),
      },
    ],
    [t]
  );

  const open = ({ id }: Role) => router.push(`/app/settings/roles/${id}`);
  const isFixed = (role: Role) => role.is_system || !canManage;
  const rowActions: RowAction<Role>[] = [
    {
      label: t("actions.view"),
      onSelect: open,
      isHidden: (role) => !isFixed(role),
    },
    { label: t("actions.edit"), onSelect: open, isHidden: isFixed },
    {
      label: t("actions.duplicate"),
      onSelect: ({ id }) => router.push(`/app/settings/roles/new?from=${id}`),
      isHidden: () => !canManage,
    },
    {
      label: t("actions.delete"),
      isDestructive: true,
      isHidden: isFixed,
      onSelect: ({ id, name, member_count }) => {
        if (member_count > 0) {
          toast.error(t("inUse", { name, count: member_count }));
          return;
        }
        ask({
          title: t("delete.title", { name }),
          description: t("delete.description"),
          confirmLabel: t("actions.delete"),
          isDestructive: true,
          run: () => act(remove(id), t("delete.done", { name })),
        });
      },
    },
  ];

  return (
    <>
      <PageHeader
        title={tp("title")}
        description={tp("description")}
        actions={
          canManage ? (
            <Button asChild>
              <Link href="/app/settings/roles/new">
                <LuPlus aria-hidden />
                {t("new")}
              </Link>
            </Button>
          ) : null
        }
      />
      <DataTable
        label={tp("title")}
        columns={columns}
        data={data}
        meta={undefined}
        params={params}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        onRefresh={refetch}
        rowActions={rowActions}
      />
      {dialog}
    </>
  );
}
