"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LuArrowLeft } from "react-icons/lu";

import { DateTime } from "@/components/shared/date-time";
import { DetailsList } from "@/components/shared/details-list";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { useConfirm } from "@/components/shared/use-confirm";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useApiAction } from "@/hooks/use-api-action";
import { useCan } from "@/hooks/use-can";
import { useLabel } from "@/hooks/use-label";
import { toApiError } from "@/lib/error-messages";
import { MODULE_CODES, type ModuleCode } from "@/types/roles";

import {
  useGetTenantQuery,
  useResumeTenantMutation,
  useRevokeModuleMutation,
} from "../tenants.api";
import { ModulesTable } from "./modules-table";
import {
  SubscriptionBadge,
  TenantStatusBadge,
  type ModuleState,
} from "./tenant-badges";
import {
  ChangePlanModal,
  GrantModuleModal,
  SuspendModal,
} from "./tenant-modals";

type OpenModal = "suspend" | "plan" | { grant: ModuleCode } | null;

export function TenantDetailScreen({ tenantId }: { tenantId: string }) {
  const t = useTranslations("tenants");
  const label = useLabel();
  const can = useCan();
  const {
    data: tenant,
    isLoading,
    error,
    refetch,
  } = useGetTenantQuery(tenantId);
  const [modal, setModal] = useState<OpenModal>(null);
  const [resume] = useResumeTenantMutation();
  const [revoke] = useRevokeModuleMutation();
  const { ask, dialog } = useConfirm();
  const act = useApiAction();

  const back = (
    <Button variant="ghost" size="sm" className="-ms-2" asChild>
      <Link href="/platform/tenants">
        <LuArrowLeft aria-hidden />
        {t("back")}
      </Link>
    </Button>
  );

  if (isLoading) return <LoadingSkeleton variant="page" />;
  if (!tenant) {
    // An address that is not an id is refused as not valid.
    const isMissing = ["TENANT_NOT_FOUND", "VALIDATION_ERROR"].includes(
      toApiError(error).code
    );
    return isMissing ? (
      <EmptyState title={t("notFound")} action={back} />
    ) : (
      <ErrorState error={error} onRetry={refetch} />
    );
  }

  const isSuspended = tenant.status === "suspended";
  const canManage = can("platform.tenant.manage");
  const close = () => setModal(null);

  const askResume = () =>
    ask({
      title: t("resume.title", { name: tenant.name }),
      description: t("resume.description"),
      confirmLabel: t("resume.submit"),
      run: () =>
        act(resume(tenant.id), t("resume.done", { name: tenant.name })),
    });
  const askRevoke = (code: ModuleCode) => {
    const name = label("modules", code);
    ask({
      title: t("revoke.title", { module: name }),
      description: t("revoke.description", { name: tenant.name }),
      confirmLabel: t("revoke.submit"),
      isDestructive: true,
      run: () =>
        act(
          revoke({ id: tenant.id, module: code }),
          t("revoke.done", { module: name })
        ),
    });
  };

  const moduleActions = (code: ModuleCode, state: ModuleState) => {
    const isGranted = state === "active" || state === "expired";
    const name = label("modules", code);
    return (
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          aria-label={`${t(isGranted ? "grant.change" : "grant.open")}: ${name}`}
          onClick={() => setModal({ grant: code })}
        >
          {t(isGranted ? "grant.change" : "grant.open")}
        </Button>
        {isGranted ? (
          <Button
            variant="outline"
            size="sm"
            aria-label={`${t("revoke.submit")}: ${name}`}
            onClick={() => askRevoke(code)}
          >
            {t("revoke.submit")}
          </Button>
        ) : null}
      </div>
    );
  };

  return (
    <>
      <div className="space-y-2">
        {back}
        <PageHeader
          title={tenant.name}
          description={tenant.slug}
          actions={
            !canManage ? null : isSuspended ? (
              <Button onClick={askResume}>{t("resume.submit")}</Button>
            ) : (
              <Button variant="destructive" onClick={() => setModal("suspend")}>
                {t("suspend.submit")}
              </Button>
            )
          }
        />
      </div>
      {isSuspended && tenant.suspended_at ? (
        <Alert variant="destructive">
          <AlertTitle>{t("suspendedNote")}</AlertTitle>
          <AlertDescription>
            <p>{tenant.suspension_reason}</p>
            <DateTime value={tenant.suspended_at} />
          </AlertDescription>
        </Alert>
      ) : null}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <SectionCard title={t("details")}>
          <DetailsList
            items={[
              {
                label: t("columns.status"),
                value: <TenantStatusBadge status={tenant.status} />,
              },
              { label: t("members"), value: String(tenant.member_count) },
              { label: t("timezone"), value: tenant.timezone },
              {
                label: t("columns.created"),
                value: <DateTime value={tenant.created_at} format="date" />,
              },
            ]}
          />
        </SectionCard>
        <SectionCard
          title={t("subscription")}
          actions={
            can("platform.plan.manage") ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setModal("plan")}
              >
                {t("changePlan.title")}
              </Button>
            ) : null
          }
        >
          <DetailsList
            items={[
              { label: t("columns.plan"), value: tenant.plan.name },
              {
                label: t("columns.status"),
                value: (
                  <SubscriptionBadge status={tenant.subscription.status} />
                ),
              },
              {
                label: t("periodStart"),
                value: (
                  <DateTime
                    value={tenant.subscription.period_start}
                    format="date"
                  />
                ),
              },
              {
                label: t("periodEnd"),
                value: (
                  <DateTime
                    value={tenant.subscription.period_end}
                    format="date"
                  />
                ),
              },
            ]}
          />
        </SectionCard>
        <SectionCard
          title={t("modules")}
          description={t("modulesHint")}
          className="lg:col-span-2"
        >
          <ModulesTable
            codes={MODULE_CODES}
            modules={tenant.modules}
            actions={can("platform.module.manage") ? moduleActions : undefined}
          />
        </SectionCard>
      </div>
      {modal === "suspend" ? (
        <SuspendModal tenant={tenant} onClose={close} />
      ) : null}
      {modal === "plan" ? (
        <ChangePlanModal tenant={tenant} onClose={close} />
      ) : null}
      {modal && typeof modal === "object" ? (
        <GrantModuleModal
          tenant={tenant}
          module={modal.grant}
          onClose={close}
        />
      ) : null}
      {dialog}
    </>
  );
}
