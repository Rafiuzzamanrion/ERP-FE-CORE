"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormCheckboxGroup } from "@/components/shared/form/form-checkbox-group";
import { FormInput } from "@/components/shared/form/form-input";
import { FormModal } from "@/components/shared/form/form-modal";
import { useCan } from "@/hooks/use-can";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

import { useRoleOptions } from "../hooks/use-role-options";
import { inviteSchema } from "../schemas/users.schema";
import { useInviteUserMutation } from "../users.api";

export function InviteUserModal({ onClose }: { onClose: () => void }) {
  const t = useTranslations("users");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const canAssign = useCan()("rbac.role.assign");
  const { options } = useRoleOptions();
  const [alert, setAlert] = useState<string | null>(null);
  const [invite, { isLoading }] = useInviteUserMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(inviteSchema(tv)),
    defaultValues: { name: "", email: "", role_ids: [] as string[] },
  });

  const submit = handleSubmit(async (values) => {
    setAlert(null);
    const { error } = await invite(values);
    if (error) {
      setAlert(
        applyApiError(error, { fields: ["name", "email"], setError, t: te })
      );
      return;
    }
    toast.success(t("invite.done", { email: values.email }));
    onClose();
  });

  return (
    <FormModal
      title={t("invite.title")}
      description={t("invite.description")}
      submitLabel={t("invite.submit")}
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      <FormInput
        control={control}
        name="name"
        label={t("fields.name")}
        autoComplete="off"
        required
      />
      <FormInput
        control={control}
        name="email"
        type="email"
        label={t("fields.email")}
        autoComplete="off"
        required
      />
      {canAssign && options.length > 0 ? (
        <FormCheckboxGroup
          control={control}
          name="role_ids"
          label={t("fields.roles")}
          hint={t("rolesHint")}
          options={options}
        />
      ) : null}
    </FormModal>
  );
}
