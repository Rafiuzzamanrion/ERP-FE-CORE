"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { LuCopy, LuShieldX } from "react-icons/lu";

import { useSession } from "@/components/providers/session-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { FormAlert } from "@/components/shared/form/form-alert";
import { FormInput } from "@/components/shared/form/form-input";
import { FormSwitch } from "@/components/shared/form/form-switch";
import { FormTextarea } from "@/components/shared/form/form-textarea";
import { LoadingButton } from "@/components/shared/loading-button";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { useCan } from "@/hooks/use-can";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";
import type { Permissions } from "@/types/roles";

import {
  useCreateRoleMutation,
  useListPermissionsQuery,
  useListRolesQuery,
  useUpdateRoleMutation,
} from "../rbac.api";
import { roleSchema } from "../schemas/rbac.schema";
import type { PermissionInfo, Role, RoleInput } from "../types/rbac.types";
import { covers } from "../utils/grants";
import { PermissionMatrix } from "./permission-matrix";

const LIST = "/app/settings/roles";

interface RoleFormProps {
  /** The role to change. Without it, the form creates one. */
  role?: Role;
  initial: RoleInput;
  permissions: PermissionInfo[];
  isReadOnly: boolean;
}

function RoleForm({ role, initial, permissions, isReadOnly }: RoleFormProps) {
  const t = useTranslations("roles");
  const tc = useTranslations("common");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const router = useRouter();
  const [alert, setAlert] = useState<string | null>(null);
  const [create, creating] = useCreateRoleMutation();
  const [update, updating] = useUpdateRoleMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(roleSchema(tv)),
    defaultValues: initial,
  });

  const submit = handleSubmit(async (body) => {
    setAlert(null);
    const { error } = await (role
      ? update({ id: role.id, body })
      : create(body));
    if (error) {
      setAlert(
        applyApiError(error, {
          fields: ["name", "description"],
          setError,
          t: te,
        })
      );
      return;
    }
    toast.success(t(role ? "saved" : "created", { name: body.name }));
    router.push(LIST);
  });

  return (
    <form onSubmit={submit} noValidate className="max-w-3xl space-y-6">
      <FormAlert message={alert} />
      <SectionCard title={t("about")}>
        <FieldGroup className="gap-5">
          <FormInput
            control={control}
            name="name"
            label={t("fields.name")}
            disabled={isReadOnly}
            autoComplete="off"
            required
          />
          <FormTextarea
            control={control}
            name="description"
            label={t("fields.description")}
            disabled={isReadOnly}
            rows={2}
          />
          <FormSwitch
            control={control}
            name="requires_two_factor"
            label={t("fields.twoFactor")}
            hint={t("twoFactorHint")}
            disabled={isReadOnly}
          />
        </FieldGroup>
      </SectionCard>
      <SectionCard
        title={t("permissions")}
        description={isReadOnly ? undefined : t("permissionsHint")}
      >
        <Controller
          control={control}
          name="permissions"
          render={({ field }) => (
            <PermissionMatrix
              permissions={permissions}
              value={field.value}
              onChange={field.onChange}
              disabled={isReadOnly}
            />
          )}
        />
      </SectionCard>
      {isReadOnly ? null : (
        <div className="flex flex-wrap gap-2">
          <LoadingButton
            type="submit"
            isLoading={creating.isLoading || updating.isLoading}
          >
            {t(role ? "save" : "create")}
          </LoadingButton>
          <Button variant="outline" asChild>
            <Link href={LIST}>{tc("cancel")}</Link>
          </Button>
        </div>
      )}
    </form>
  );
}

const NEW_ROLE: RoleInput = {
  name: "",
  description: "",
  requires_two_factor: false,
  permissions: {},
};

interface RoleEditorProps {
  roleId?: string;
  /** Starts a new role with the permissions of this one. */
  copyOf?: string;
}

export function RoleEditor({ roleId, copyOf }: RoleEditorProps) {
  const t = useTranslations("roles");
  const tp = useTranslations("pages");
  const canManage = useCan()("rbac.role.manage");
  const held = useSession().permissions;
  const roles = useListRolesQuery();
  const permissions = useListPermissionsQuery();

  if (roles.isLoading || permissions.isLoading) {
    return <LoadingSkeleton variant="page" />;
  }
  if (!roles.data || !permissions.data) {
    const retry = () => {
      void roles.refetch();
      void permissions.refetch();
    };
    return <ErrorState onRetry={retry} />;
  }

  const sourceId = roleId ?? copyOf;
  const source = roles.data.find((role) => role.id === sourceId);
  if ((sourceId && !source) || (!roleId && !canManage)) {
    return (
      <EmptyState
        icon={LuShieldX}
        title={t(canManage ? "notFound" : "notAllowed")}
        action={
          <Button asChild>
            <Link href={LIST}>{t("back")}</Link>
          </Button>
        }
      />
    );
  }

  const isReadOnly = Boolean(roleId && (source?.is_system || !canManage));
  const ownerOnly = new Set(
    permissions.data.filter((item) => item.owner_only).map(({ code }) => code)
  );
  // A copy holds only what this person can give.
  const copied = (from: Role): Permissions =>
    Object.fromEntries(
      Object.entries(from.permissions).filter(
        ([code, scope]) =>
          !ownerOnly.has(code) && covers(held, { [code]: scope })
      )
    );
  const initial: RoleInput = !source
    ? NEW_ROLE
    : {
        name: roleId ? source.name : t("copyName", { name: source.name }),
        description: source.description,
        requires_two_factor: source.requires_two_factor,
        permissions: roleId ? source.permissions : copied(source),
      };

  return (
    <>
      <PageHeader
        title={roleId && source ? source.name : tp("newRole.title")}
        description={
          source?.is_system && roleId
            ? t("systemDescription")
            : t("editorDescription")
        }
        actions={
          roleId && canManage ? (
            <Button variant="outline" asChild>
              <Link href={{ pathname: `${LIST}/new`, query: { from: roleId } }}>
                <LuCopy aria-hidden />
                {t("actions.duplicate")}
              </Link>
            </Button>
          ) : null
        }
      />
      <RoleForm
        // Saving elsewhere, or another role, starts the form again.
        key={sourceId}
        role={roleId ? source : undefined}
        initial={initial}
        permissions={permissions.data}
        isReadOnly={isReadOnly}
      />
    </>
  );
}
