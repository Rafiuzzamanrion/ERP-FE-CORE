"use client";

import { useSession } from "@/components/providers/session-provider";
import type { CheckboxOption } from "@/components/shared/form/form-checkbox-group";
import { useListRolesQuery } from "@/features/rbac/rbac.api";
import { covers, isOwnerRole } from "@/features/rbac/utils/grants";
import { useCan } from "@/hooks/use-can";

/** The roles to choose from. A role with more than the viewer has cannot be changed. */
export function useRoleOptions() {
  const { permissions } = useSession();
  const canRead = useCan()("rbac.role.read");
  const { data: roles = [], isLoading } = useListRolesQuery(undefined, {
    skip: !canRead,
  });
  const options = roles
    .filter((role) => !isOwnerRole(role))
    .map((role): CheckboxOption => ({
      value: role.id,
      label: role.name,
      hint: role.description || undefined,
      disabled: !covers(permissions, role.permissions),
    }));
  return { roles, options, isLoading };
}
