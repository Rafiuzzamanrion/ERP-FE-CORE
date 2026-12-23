"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useViewerTimezone } from "@/components/shared/date-time";
import { FormDatePicker } from "@/components/shared/form/form-date-picker";
import { FormModal } from "@/components/shared/form/form-modal";
import { FormSelect } from "@/components/shared/form/form-select";
import { FormTextarea } from "@/components/shared/form/form-textarea";
import { useLabel } from "@/hooks/use-label";
import { calendarDateOf, startOfDay } from "@/lib/date";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";
import type { ModuleCode } from "@/types/roles";

import { changePlanSchema, suspendSchema } from "../schemas/tenants.schema";
import {
  useChangePlanMutation,
  useGrantModuleMutation,
  useListPlansQuery,
  useSuspendTenantMutation,
} from "../tenants.api";
import type { PlatformTenantDetail } from "../types/tenants.types";

interface TenantModalProps {
  tenant: PlatformTenantDetail;
  onClose: () => void;
}

export function SuspendModal({ tenant, onClose }: TenantModalProps) {
  const t = useTranslations("tenants");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const [suspend, { isLoading }] = useSuspendTenantMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(suspendSchema(tv)),
    defaultValues: { reason: "" },
  });
  const submit = handleSubmit(async ({ reason }) => {
    setAlert(null);
    const { error } = await suspend({ id: tenant.id, reason });
    if (error) {
      setAlert(applyApiError(error, { fields: ["reason"], setError, t: te }));
      return;
    }
    toast.success(t("suspend.done", { name: tenant.name }));
    onClose();
  });
  return (
    <FormModal
      title={t("suspend.title", { name: tenant.name })}
      description={t("suspend.description")}
      submitLabel={t("suspend.submit")}
      isDestructive
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      <FormTextarea
        control={control}
        name="reason"
        label={t("suspend.reason")}
        hint={t("suspend.reasonHint")}
        rows={3}
        required
      />
    </FormModal>
  );
}

export function ChangePlanModal({ tenant, onClose }: TenantModalProps) {
  const t = useTranslations("tenants");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const { data: plans = [] } = useListPlansQuery();
  const [alert, setAlert] = useState<string | null>(null);
  const [change, { isLoading }] = useChangePlanMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(changePlanSchema(tv)),
    defaultValues: { plan_code: "" },
  });
  const submit = handleSubmit(async ({ plan_code }) => {
    setAlert(null);
    const { error } = await change({ id: tenant.id, plan_code });
    if (error) {
      setAlert(
        applyApiError(error, { fields: ["plan_code"], setError, t: te })
      );
      return;
    }
    toast.success(t("changePlan.done"));
    onClose();
  });
  return (
    <FormModal
      title={t("changePlan.title")}
      description={t("changePlan.description")}
      submitLabel={t("changePlan.submit")}
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      <FormSelect
        control={control}
        name="plan_code"
        label={t("columns.plan")}
        placeholder={t("changePlan.placeholder")}
        options={plans
          .filter(({ code }) => code !== tenant.plan.code)
          .map(({ code, name }) => ({ value: code, label: name }))}
        required
      />
    </FormModal>
  );
}

export function GrantModuleModal({
  tenant,
  module,
  onClose,
}: TenantModalProps & { module: ModuleCode }) {
  const t = useTranslations("tenants");
  const te = useTranslations("errors");
  const name = useLabel()("modules", module);
  const timezone = useViewerTimezone();
  const current = tenant.modules.find((m) => m.module_code === module);
  // The end is the midnight after the last day, so the last day is just before it.
  const lastDay =
    current?.status === "active" && current.valid_until
      ? calendarDateOf(
          new Date(Date.parse(current.valid_until) - 1).toISOString(),
          timezone
        )
      : "";
  const [alert, setAlert] = useState<string | null>(null);
  const [grant, { isLoading }] = useGrantModuleMutation();
  const { control, handleSubmit, setError } = useForm({
    defaultValues: { valid_until: lastDay },
  });
  const submit = handleSubmit(async ({ valid_until }) => {
    setAlert(null);
    const { error } = await grant({
      id: tenant.id,
      module,
      valid_until: valid_until ? startOfDay(valid_until, timezone, 1) : null,
    });
    if (error) {
      setAlert(
        applyApiError(error, { fields: ["valid_until"], setError, t: te })
      );
      return;
    }
    toast.success(t("grant.done", { module: name }));
    onClose();
  });
  return (
    <FormModal
      title={t("grant.title", { module: name })}
      description={t("grant.description", { name: tenant.name })}
      submitLabel={t("grant.submit")}
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      <FormDatePicker
        control={control}
        name="valid_until"
        label={t("grant.lastDay")}
        hint={t("grant.lastDayHint")}
      />
    </FormModal>
  );
}
