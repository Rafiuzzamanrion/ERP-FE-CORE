"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormCheckboxGroup } from "@/components/shared/form/form-checkbox-group";
import { FormModal } from "@/components/shared/form/form-modal";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { errorKey, toApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

import { useRoleOptions } from "../hooks/use-role-options";
import type { Member } from "../types/users.types";
import { useSetUserRolesMutation } from "../users.api";

interface ChangeRolesModalProps {
  member: Member;
  onClose: () => void;
}

export function ChangeRolesModal({ member, onClose }: ChangeRolesModalProps) {
  const t = useTranslations("users");
  const te = useTranslations("errors");
  const { options, isLoading: isLoadingRoles } = useRoleOptions();
  const [alert, setAlert] = useState<string | null>(null);
  const [setRoles, { isLoading }] = useSetUserRolesMutation();
  const { control, handleSubmit } = useForm({
    defaultValues: { role_ids: member.roles.map((role) => role.id) },
  });

  const submit = handleSubmit(async ({ role_ids }) => {
    setAlert(null);
    const { error } = await setRoles({ id: member.id, role_ids });
    if (error) {
      setAlert(te(errorKey(toApiError(error).code)));
      return;
    }
    toast.success(t("changeRoles.done", { name: member.name }));
    onClose();
  });

  return (
    <FormModal
      title={t("changeRoles.title", { name: member.name })}
      description={t("changeRoles.description")}
      submitLabel={t("changeRoles.submit")}
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      {isLoadingRoles ? (
        <LoadingSkeleton count={3} />
      ) : (
        <FormCheckboxGroup
          control={control}
          name="role_ids"
          label={t("fields.roles")}
          hint={t("rolesHint")}
          options={options}
        />
      )}
    </FormModal>
  );
}
