"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { LuPlus } from "react-icons/lu";

import { useSession } from "@/components/providers/session-provider";
import { AvatarWithName } from "@/components/shared/avatar-with-name";
import {
  DataTable,
  type DataTableColumn,
  type RowAction,
} from "@/components/shared/data-table/data-table";
import {
  filterRules,
  useTableParams,
} from "@/components/shared/data-table/use-table-params";
import { FilterBar } from "@/components/shared/filter-bar";
import { PageHeader } from "@/components/shared/page-header";
import { useConfirm } from "@/components/shared/use-confirm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApiAction } from "@/hooks/use-api-action";

import { useListStaffQuery, useRemoveStaffMutation } from "../rbac.api";
import { PLATFORM_ROLES, type StaffMember } from "../types/rbac.types";
import { StaffModal } from "./staff-modal";

const KNOWN = {
  filters: {
    search: filterRules.search,
    role: filterRules.oneOf(PLATFORM_ROLES),
  },
};

export function StaffScreen() {
  const t = useTranslations("staff");
  const tp = useTranslations("pages.staff");
  const { user } = useSession();
  const params = useTableParams(KNOWN);
  const { search, role } = params.filters;
  const { page, limit } = params;
  const list = useListStaffQuery({ page, limit, search, role });
  const [isAdding, setIsAdding] = useState(false);
  const [changing, setChanging] = useState<StaffMember | null>(null);
  const [remove] = useRemoveStaffMutation();
  const { ask, dialog } = useConfirm();
  const act = useApiAction();

  const columns = useMemo(
    (): DataTableColumn<StaffMember>[] => [
      {
        id: "name",
        header: t("columns.name"),
        cell: ({ row: { original } }) => (
          <AvatarWithName name={original.name} detail={original.email} />
        ),
      },
      {
        id: "role",
        header: t("columns.role"),
        cell: ({ row: { original } }) => (
          <Badge variant="outline">{t(`roles.${original.role}`)}</Badge>
        ),
      },
    ],
    [t]
  );

  const isSelf = (member: StaffMember) => member.user_id === user.id;
  const rowActions: RowAction<StaffMember>[] = [
    {
      label: t("actions.change"),
      onSelect: setChanging,
      isHidden: isSelf,
    },
    {
      label: t("actions.remove"),
      isDestructive: true,
      isHidden: isSelf,
      onSelect: ({ user_id, name }) =>
        ask({
          title: t("remove.title", { name }),
          description: t("remove.description"),
          confirmLabel: t("actions.remove"),
          isDestructive: true,
          run: () => act(remove(user_id), t("remove.done", { name })),
        }),
    },
  ];

  return (
    <>
      <PageHeader
        title={tp("title")}
        description={tp("description")}
        actions={
          <Button onClick={() => setIsAdding(true)}>
            <LuPlus aria-hidden />
            {t("add.open")}
          </Button>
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
        error={list.error}
        onRefresh={list.refetch}
        rowActions={rowActions}
        toolbar={
          <FilterBar
            values={params.filters}
            onChange={params.setFilters}
            searchLabel={t("search")}
            filters={[
              {
                key: "role",
                label: t("columns.role"),
                options: PLATFORM_ROLES.map((value) => ({
                  value,
                  label: t(`roles.${value}`),
                })),
              },
            ]}
          />
        }
      />
      {isAdding ? <StaffModal onClose={() => setIsAdding(false)} /> : null}
      {changing ? (
        <StaffModal member={changing} onClose={() => setChanging(null)} />
      ) : null}
      {dialog}
    </>
  );
}
