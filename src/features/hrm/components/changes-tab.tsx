"use client";

import { useTranslations } from "next-intl";

import { DetailsList } from "@/components/shared/details-list";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { useConfirm } from "@/components/shared/use-confirm";
import { Button } from "@/components/ui/button";
import { RequestSteps } from "@/features/approvals/components/request-steps";
import { useApiAction } from "@/hooks/use-api-action";
import { formatCalendarDate, formatDate } from "@/lib/date";

import {
  useCancelLifecycleMutation,
  useListLifecycleOfQuery,
} from "../hrm.api";
import type { LifecycleAction } from "../types/hrm.types";
import {
  LifecycleProblem,
  LifecycleStatusBadge,
  useChangeText,
} from "./lifecycle-status";

/** The question before a change is cancelled. */
export function useCancelLifecycle() {
  const t = useTranslations("hrm.lifecycle");
  const act = useApiAction();
  const { ask, dialog } = useConfirm();
  const [cancel] = useCancelLifecycleMutation();
  return {
    dialog,
    askToCancel: (id: string) =>
      ask({
        title: t("cancelTitle"),
        description: t("cancelHint"),
        confirmLabel: t("cancel"),
        isDestructive: true,
        run: () => act(cancel(id), t("cancelled")),
      }),
  };
}

function ChangeCard({
  action,
  onCancel,
}: {
  action: LifecycleAction;
  onCancel: () => void;
}) {
  const t = useTranslations("hrm.lifecycle");
  const textOf = useChangeText();
  return (
    <SectionCard
      title={t(`types.${action.type}`)}
      description={t("askedBy", {
        name: action.created_by ?? "–",
        date: formatDate(action.created_at),
      })}
      actions={
        <>
          {action.is_back_dated ? (
            <StatusBadge tone="warning">{t("backDatedShort")}</StatusBadge>
          ) : null}
          <LifecycleStatusBadge status={action.status} />
          {action.can_cancel ? (
            <Button variant="outline" size="sm" onClick={onCancel}>
              {t("cancel")}
            </Button>
          ) : null}
        </>
      }
    >
      <LifecycleProblem code={action.problem} />
      <div className="grid gap-6 lg:grid-cols-2">
        <DetailsList
          items={[
            {
              label: t("effective_from"),
              value: formatCalendarDate(action.effective_from),
            },
            ...action.changes.map(textOf),
            { label: t("reason"), value: action.reason },
            ...(action.note ? [{ label: t("note"), value: action.note }] : []),
          ]}
        />
        {action.approval_request_id ? (
          <RequestSteps requestId={action.approval_request_id} />
        ) : null}
      </div>
    </SectionCard>
  );
}

/** Every promotion, transfer and so on of one person, the newest first. */
export function ChangesTab({ employeeId }: { employeeId: string }) {
  const t = useTranslations("hrm.lifecycle");
  const { askToCancel, dialog } = useCancelLifecycle();
  // The approvers decide elsewhere, so what was loaded before may be old.
  const { data, isLoading, error, refetch } = useListLifecycleOfQuery(
    employeeId,
    { refetchOnMountOrArgChange: true }
  );
  if (isLoading) return <LoadingSkeleton surface="page" />;
  if (!data) return <ErrorState error={error} onRetry={refetch} />;
  if (data.length === 0) {
    return (
      <EmptyState title={t("noChanges")} description={t("noChangesHint")} />
    );
  }
  return (
    <>
      {data.map((action) => (
        <ChangeCard
          key={action.id}
          action={action}
          onCancel={() => askToCancel(action.id)}
        />
      ))}
      {dialog}
    </>
  );
}
