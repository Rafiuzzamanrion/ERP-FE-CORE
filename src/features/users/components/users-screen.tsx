"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { LuUserPlus } from "react-icons/lu";

import { useSession } from "@/components/providers/session-provider";
import { AvatarWithName } from "@/components/shared/avatar-with-name";
import {
  DataTable,
  type DataTableColumn,
  type RowAction,
} from "@/components/shared/data-table/data-table";
import {
  filterRules,
  toListQuery,
  useTableParams,
} from "@/components/shared/data-table/use-table-params";
import { DateTime } from "@/components/shared/date-time";
import { FilterBar } from "@/components/shared/filter-bar";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { useConfirm } from "@/components/shared/use-confirm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isOwnerRole } from "@/features/rbac/utils/grants";
import { useApiAction } from "@/hooks/use-api-action";
import { useCan } from "@/hooks/use-can";

import { useRoleOptions } from "../hooks/use-role-options";
import type { Member, MembershipStatus } from "../types/users.types";
import {
  useCancelInviteMutation,
  useDeactivateUserMutation,
  useListUsersQuery,
  useReactivateUserMutation,
  useResendInviteMutation,
} from "../users.api";
import { ChangeRolesModal } from "./change-roles-modal";
import { InviteUserModal } from "./invite-user-modal";

const TONES: Record<MembershipStatus, StatusTone> = {
  active: "success",
  invited: "info",
  deactivated: "neutral",
};
const STATUSES = ["active", "invited", "deactivated"] as const;
const KNOWN = {
  filters: {
    search: filterRules.search,
    status: filterRules.oneOf(STATUSES),
    role_id: filterRules.id,
  },
  sorts: ["name", "joined_at"],
};

export function UsersScreen() {
  const t = useTranslations("users");
  const tp = useTranslations("pages.users");
  const can = useCan();
  const { user } = useSession();
  const params = useTableParams(KNOWN);
  const { search, status, role_id } = params.filters;
  const list = useListUsersQuery({
    ...toListQuery(params),
    search,
    status,
    role_id,
  });
  const { roles } = useRoleOptions();
  const [isInviting, setIsInviting] = useState(false);
  const [changing, setChanging] = useState<Member | null>(null);
  const { ask, dialog } = useConfirm();
  const act = useApiAction();
  const [resend] = useResendInviteMutation();
  const [cancel] = useCancelInviteMutation();
  const [deactivate] = useDeactivateUserMutation();
  const [reactivate] = useReactivateUserMutation();

  const columns = useMemo(
    (): DataTableColumn<Member>[] => [
      {
        id: "name",
        header: t("columns.name"),
        enableSorting: true,
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <AvatarWithName
            name={original.name}
            detail={original.email}
            imageUrl={original.avatar_url ?? undefined}
          />
        ),
      },
      {
        id: "roles",
        header: t("columns.roles"),
        cell: ({ row: { original } }) => (
          <div className="flex flex-wrap gap-1">
            {original.roles.length === 0 ? (
              <span className="text-muted-foreground">{t("noRoles")}</span>
            ) : (
              original.roles.map((role) => (
                <Badge key={role.id} variant="outline">
                  {role.name}
                </Badge>
              ))
            )}
          </div>
        ),
      },
      {
        id: "status",
        header: t("columns.status"),
        cell: ({ row: { original } }) => (
          <StatusBadge tone={TONES[original.status]}>
            {t(`statuses.${original.status}`)}
          </StatusBadge>
        ),
      },
      {
        id: "joined_at",
        header: t("columns.joined"),
        enableSorting: true,
        cell: ({ row: { original } }) =>
          original.joined_at ? (
            <DateTime value={original.joined_at} format="date" />
          ) : (
            "–"
          ),
      },
    ],
    [t]
  );

  /** Nobody can do these to the owner or to themselves. */
  const isProtected = (member: Member) =>
    member.user_id === user.id || member.roles.some(isOwnerRole);

  const rowActions: RowAction<Member>[] = [
    {
      label: t("actions.changeRoles"),
      onSelect: setChanging,
      isHidden: (member) =>
        !can("rbac.role.assign") ||
        !can("rbac.role.read") ||
        isProtected(member),
    },
    {
      label: t("actions.resend"),
      onSelect: ({ id, email }) => void act(resend(id), t("resent", { email })),
      isHidden: (member) =>
        !can("users.user.invite") || member.status !== "invited",
    },
    {
      label: t("actions.cancel"),
      isDestructive: true,
      onSelect: ({ id, name }) =>
        ask({
          title: t("cancel.title", { name }),
          description: t("cancel.description"),
          confirmLabel: t("actions.cancel"),
          isDestructive: true,
          run: () => act(cancel(id), t("cancel.done", { name })),
        }),
      isHidden: (member) =>
        !can("users.user.invite") || member.status !== "invited",
    },
    {
      label: t("actions.deactivate"),
      isDestructive: true,
      onSelect: ({ id, name }) =>
        ask({
          title: t("deactivate.title", { name }),
          description: t("deactivate.description"),
          confirmLabel: t("actions.deactivate"),
          isDestructive: true,
          run: () => act(deactivate(id), t("deactivate.done", { name })),
        }),
      isHidden: (member) =>
        !can("users.user.deactivate") ||
        member.status !== "active" ||
        isProtected(member),
    },
    {
      label: t("actions.reactivate"),
      onSelect: ({ id, name, joined_at }) =>
        ask({
          title: t("reactivate.title", { name }),
          description: joined_at
            ? t("reactivate.description")
            : t("reactivate.inviteDescription"),
          confirmLabel: t("actions.reactivate"),
          run: () => act(reactivate(id), t("reactivate.done", { name })),
        }),
      isHidden: (member) =>
        !can("users.user.deactivate") || member.status !== "deactivated",
    },
  ];

  return (
    <>
      <PageHeader
        title={tp("title")}
        description={tp("description")}
        actions={
          can("users.user.invite") ? (
            <Button onClick={() => setIsInviting(true)}>
              <LuUserPlus aria-hidden />
              {t("invite.open")}
            </Button>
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
                key: "status",
                label: t("columns.status"),
                options: STATUSES.map((value) => ({
                  value,
                  label: t(`statuses.${value}`),
                })),
              },
              ...(roles.length > 0
                ? [
                    {
                      key: "role_id",
                      label: t("role"),
                      options: roles.map(({ id, name }) => ({
                        value: id,
                        label: name,
                      })),
                    },
                  ]
                : []),
            ]}
          />
        }
      />
      {isInviting ? (
        <InviteUserModal onClose={() => setIsInviting(false)} />
      ) : null}
      {changing ? (
        <ChangeRolesModal member={changing} onClose={() => setChanging(null)} />
      ) : null}
      {dialog}
    </>
  );
}
