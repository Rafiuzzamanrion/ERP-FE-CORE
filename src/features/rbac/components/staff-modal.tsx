"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormInput } from "@/components/shared/form/form-input";
import { FormModal } from "@/components/shared/form/form-modal";
import { FormSelect } from "@/components/shared/form/form-select";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

import { useAssignStaffMutation } from "../rbac.api";
import { staffSchema } from "../schemas/rbac.schema";
import {
  PLATFORM_ROLES,
  type PlatformRole,
  type StaffMember,
} from "../types/rbac.types";

interface StaffModalProps {
  /** Whose role to change. Without it, the form adds somebody. */
  member?: StaffMember;
  onClose: () => void;
}

export function StaffModal({ member, onClose }: StaffModalProps) {
  const t = useTranslations("staff");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const [assign, { isLoading }] = useAssignStaffMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(staffSchema(tv)),
    defaultValues: {
      email: member?.email ?? "",
      role: member?.role ?? ("platform_support" as PlatformRole),
    },
  });

  const submit = handleSubmit(async (values) => {
    setAlert(null);
    const { data, error } = await assign(values);
    if (error) {
      setAlert(
        applyApiError(error, { fields: ["email", "role"], setError, t: te })
      );
      return;
    }
    toast.success(t("saved", { name: data.name }));
    onClose();
  });

  return (
    <FormModal
      title={member ? t("change.title", { name: member.name }) : t("add.title")}
      description={member ? undefined : t("add.description")}
      submitLabel={t(member ? "change.submit" : "add.submit")}
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      {member ? null : (
        <FormInput
          control={control}
          name="email"
          type="email"
          label={t("fields.email")}
          autoComplete="off"
          required
        />
      )}
      <FormSelect
        control={control}
        name="role"
        label={t("fields.role")}
        hint={t("roleHint")}
        options={PLATFORM_ROLES.map((value) => ({
          value,
          label: t(`roles.${value}`),
        }))}
        required
      />
    </FormModal>
  );
}
