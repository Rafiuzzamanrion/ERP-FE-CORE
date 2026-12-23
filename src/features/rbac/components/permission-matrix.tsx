"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";

import { useSession } from "@/components/providers/session-provider";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLabel } from "@/hooks/use-label";
import type { Permissions, Scope } from "@/types/roles";

import type { PermissionInfo } from "../types/rbac.types";
import { covers } from "../utils/grants";

interface PermissionMatrixProps {
  permissions: PermissionInfo[];
  value: Permissions;
  onChange: (value: Permissions) => void;
  disabled?: boolean;
}

/** module → resource → its permissions, in the order of the API. */
function groupPermissions(permissions: PermissionInfo[]) {
  const modules = new Map<string, Map<string, PermissionInfo[]>>();
  for (const permission of permissions) {
    const resource = permission.code.split(".").slice(0, 2).join(".");
    const resources = modules.get(permission.module) ?? new Map();
    modules.set(permission.module, resources);
    resources.set(resource, [...(resources.get(resource) ?? []), permission]);
  }
  return modules;
}

/** What a role may do, and how far each permission reaches. */
export function PermissionMatrix({
  permissions,
  value,
  onChange,
  disabled = false,
}: PermissionMatrixProps) {
  const t = useTranslations("roles");
  const label = useLabel();
  const id = useId();
  const own = useSession().permissions;

  const set = (code: string, scope: Scope | null) => {
    const { [code]: _removed, ...rest } = value;
    onChange(scope ? { ...rest, [code]: scope } : rest);
  };

  const row = ({ code, description, scopes, owner_only }: PermissionInfo) => {
    const fieldId = `${id}-${code}`;
    const scope = value[code];
    // Nobody can give a permission that they do not have.
    const grantable = owner_only
      ? []
      : scopes.filter((item) => covers(own, { [code]: item }));
    const isLocked = disabled || (grantable.length === 0 && !scope);
    const widest = grantable.at(-1);
    const name = label("permissions", code, description);
    return (
      <div
        key={code}
        className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-1"
      >
        <Field
          orientation="horizontal"
          data-disabled={isLocked}
          className="w-auto"
        >
          <Checkbox
            id={fieldId}
            checked={scope !== undefined}
            disabled={isLocked}
            aria-describedby={owner_only ? `${fieldId}-hint` : undefined}
            onCheckedChange={(checked) =>
              set(code, checked === true ? (widest ?? null) : null)
            }
          />
          <FieldContent>
            <FieldLabel htmlFor={fieldId}>{name}</FieldLabel>
            {owner_only ? (
              <FieldDescription id={`${fieldId}-hint`}>
                {t("ownerOnly")}
              </FieldDescription>
            ) : null}
          </FieldContent>
        </Field>
        {scopes.length > 1 && scope ? (
          <Select
            value={scope}
            disabled={disabled}
            onValueChange={(next) => set(code, next as Scope)}
          >
            <SelectTrigger
              size="sm"
              aria-label={t("scopeOf", { permission: name })}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {scopes.map((item) => (
                <SelectItem
                  key={item}
                  value={item}
                  disabled={!grantable.includes(item)}
                >
                  {t(`scopes.${item}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>
    );
  };

  return (
    <FieldGroup className="gap-6">
      {[...groupPermissions(permissions)].map(([module, resources]) => (
        <FieldSet key={module} className="gap-4 rounded-xl border p-4">
          {/* In a legend the border would run through the text. */}
          <FieldLegend className="float-start mb-0 w-full">
            {label("areas", module)}
          </FieldLegend>
          {[...resources].map(([resource, items]) => (
            <div
              key={resource}
              role="group"
              aria-labelledby={`${id}-${resource}`}
              className="space-y-1"
            >
              {resources.size > 1 ? (
                <p
                  id={`${id}-${resource}`}
                  className="text-sm font-medium text-muted-foreground"
                >
                  {label("resources", resource)}
                </p>
              ) : (
                <p id={`${id}-${resource}`} className="sr-only">
                  {label("resources", resource)}
                </p>
              )}
              {items.map(row)}
            </div>
          ))}
        </FieldSet>
      ))}
    </FieldGroup>
  );
}
