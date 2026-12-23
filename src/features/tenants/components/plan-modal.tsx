"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { FormCheckboxGroup } from "@/components/shared/form/form-checkbox-group";
import { FormInput } from "@/components/shared/form/form-input";
import { FormModal } from "@/components/shared/form/form-modal";
import { useLabel } from "@/hooks/use-label";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";
import { MODULE_CODES } from "@/types/roles";

import { planSchema } from "../schemas/tenants.schema";
import { useUpdatePlanMutation } from "../tenants.api";
import type { Plan } from "../types/tenants.types";

type Schema = ReturnType<typeof planSchema>;

const asText = (value: number | null) => (value === null ? "" : String(value));

export function PlanModal({
  plan,
  onClose,
}: {
  plan: Plan;
  onClose: () => void;
}) {
  const t = useTranslations("plans");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const label = useLabel();
  const [alert, setAlert] = useState<string | null>(null);
  const [update, { isLoading }] = useUpdatePlanMutation();
  const { control, handleSubmit, setError } = useForm<
    z.input<Schema>,
    unknown,
    z.output<Schema>
  >({
    resolver: zodResolver(planSchema(tv)),
    defaultValues: {
      name: plan.name,
      price:
        plan.price_minor === null ? "" : (plan.price_minor / 100).toFixed(2),
      period_days: String(plan.period_days),
      max_users: asText(plan.max_users),
      module_codes: plan.module_codes,
    },
  });

  const submit = handleSubmit(async ({ price, ...values }) => {
    setAlert(null);
    const { error } = await update({
      code: plan.code,
      body: { ...values, price_minor: price },
    });
    if (error) {
      setAlert(
        applyApiError(error, {
          fields: ["name", "period_days", "max_users", "module_codes"],
          setError,
          t: te,
        })
      );
      return;
    }
    toast.success(t("saved", { name: values.name }));
    onClose();
  });

  return (
    <FormModal
      title={t("editTitle", { name: plan.name })}
      description={t("editDescription")}
      submitLabel={t("save")}
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      <FormInput
        control={control}
        name="name"
        label={t("columns.name")}
        required
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <FormInput
          control={control}
          name="price"
          label={t("fields.price", { currency: plan.currency })}
          hint={t("fields.priceHint")}
          inputMode="decimal"
        />
        <FormInput
          control={control}
          name="period_days"
          label={t("fields.period")}
          inputMode="numeric"
          required
        />
      </div>
      <FormInput
        control={control}
        name="max_users"
        label={t("fields.maxUsers")}
        hint={t("fields.maxUsersHint")}
        inputMode="numeric"
      />
      <FormCheckboxGroup
        control={control}
        name="module_codes"
        label={t("columns.modules")}
        options={MODULE_CODES.map((value) => ({
          value,
          label: label("modules", value),
        }))}
      />
    </FormModal>
  );
}
