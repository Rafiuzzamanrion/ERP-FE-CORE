"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useSessionStore } from "@/components/providers/session-provider";
import { DateTime } from "@/components/shared/date-time";
import { DetailsList } from "@/components/shared/details-list";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { FormAlert } from "@/components/shared/form/form-alert";
import { FormInput } from "@/components/shared/form/form-input";
import { FormSelect } from "@/components/shared/form/form-select";
import { FormTimezone } from "@/components/shared/form/form-timezone";
import { LoadingButton } from "@/components/shared/loading-button";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { ImageUpload } from "@/components/shared/upload/image-upload";
import { PictureAvatar } from "@/components/shared/avatar-with-name";
import { FieldGroup } from "@/components/ui/field";
import { useApiAction } from "@/hooks/use-api-action";
import { useCan } from "@/hooks/use-can";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";
import { MODULE_CODES } from "@/types/roles";

import { companySchema } from "../schemas/tenants.schema";
import {
  useGetCurrentTenantQuery,
  useRemoveLogoMutation,
  useSetLogoMutation,
  useUpdateCurrentTenantMutation,
} from "../tenants.api";
import type { TenantDetail } from "../types/tenants.types";
import { ModulesTable } from "./modules-table";
import { moduleStateOf, SubscriptionBadge } from "./tenant-badges";

function CompanyForm({
  tenant,
  isReadOnly,
}: {
  tenant: TenantDetail;
  isReadOnly: boolean;
}) {
  const t = useTranslations("company");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const store = useSessionStore();
  const [alert, setAlert] = useState<string | null>(null);
  const [update, { isLoading }] = useUpdateCurrentTenantMutation();
  const { name, timezone, locale } = tenant;
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(companySchema(tv)),
    values: { name, timezone, locale },
  });

  const submit = handleSubmit(async (values) => {
    setAlert(null);
    const { error } = await update(values);
    if (error) {
      setAlert(
        applyApiError(error, {
          fields: ["name", "timezone", "locale"],
          setError,
          t: te,
        })
      );
      return;
    }
    toast.success(t("saved"));
    // The company's name at the top comes from the session. It can wait if this fails.
    if (values.name !== name) store.refresh().catch(() => undefined);
  });

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup className="gap-5">
        <FormAlert message={alert} />
        <FormInput
          control={control}
          name="name"
          label={t("fields.name")}
          autoComplete="organization"
          disabled={isReadOnly}
          required
        />
        <FormTimezone
          control={control}
          name="timezone"
          label={t("fields.timezone")}
          disabled={isReadOnly}
        />
        <FormSelect
          control={control}
          name="locale"
          label={t("fields.locale")}
          options={[{ value: "en", label: t("english") }]}
          disabled={isReadOnly}
        />
        {isReadOnly ? null : (
          <LoadingButton
            type="submit"
            isLoading={isLoading}
            className="self-start"
          >
            {t("save")}
          </LoadingButton>
        )}
      </FieldGroup>
    </form>
  );
}

function CompanyLogo({ tenant }: { tenant: TenantDetail }) {
  const t = useTranslations("company");
  const act = useApiAction();
  const [setLogo] = useSetLogoMutation();
  const [removeLogo] = useRemoveLogoMutation();
  return (
    <ImageUpload
      label={t("logo")}
      hasImage={Boolean(tenant.logo_url)}
      preview={<PictureAvatar name={tenant.name} imageUrl={tenant.logo_url} />}
      onSave={(file) => act(setLogo(file), t("logoSaved"))}
      onRemove={() => act(removeLogo(), t("logoRemoved"))}
    />
  );
}

export function CompanyScreen() {
  const t = useTranslations("company");
  const tp = useTranslations("pages.company");
  const canUpdate = useCan()("tenants.tenant.update");
  const {
    data: tenant,
    isLoading,
    error,
    refetch,
  } = useGetCurrentTenantQuery();

  if (isLoading) return <LoadingSkeleton variant="page" />;
  if (!tenant) return <ErrorState error={error} onRetry={refetch} />;

  const { subscription, modules } = tenant;
  const enabled = MODULE_CODES.filter((code) => {
    const state = moduleStateOf(modules.find((m) => m.module_code === code));
    return state === "active" || state === "expired";
  });
  return (
    <>
      <PageHeader title={tp("title")} description={tp("description")} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SectionCard title={t("details")}>
          <CompanyForm tenant={tenant} isReadOnly={!canUpdate} />
        </SectionCard>
        <div className="grid min-w-0 grid-cols-1 gap-4">
          {canUpdate ? (
            <SectionCard title={t("logo")} description={t("logoHint")}>
              <CompanyLogo tenant={tenant} />
            </SectionCard>
          ) : null}
          <SectionCard title={t("plan")} description={t("planHint")}>
            <DetailsList
              items={[
                { label: t("currentPlan"), value: tenant.plan.name },
                {
                  label: t("status"),
                  value: <SubscriptionBadge status={subscription.status} />,
                },
                {
                  label: t("periodEnd"),
                  value: (
                    <DateTime value={subscription.period_end} format="date" />
                  ),
                },
              ]}
            />
            {enabled.length > 0 ? (
              <ModulesTable codes={enabled} modules={modules} />
            ) : (
              <EmptyState className="py-8" title={t("noModules")} />
            )}
          </SectionCard>
        </div>
      </div>
    </>
  );
}
