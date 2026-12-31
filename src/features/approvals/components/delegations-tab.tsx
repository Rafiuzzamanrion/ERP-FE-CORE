"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { LuPlus } from "react-icons/lu";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { FormDatePicker } from "@/components/shared/form/form-date-picker";
import { FormInput } from "@/components/shared/form/form-input";
import { FormMultiSelect } from "@/components/shared/form/form-multi-select";
import { SchemaModal } from "@/components/shared/form/schema-modal";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { SectionHeader } from "@/components/shared/section-header";
import { SimpleTable } from "@/components/shared/simple-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { useConfirm } from "@/components/shared/use-confirm";
import { useSession } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { useApiAction } from "@/hooks/use-api-action";
import { useLabel } from "@/hooks/use-label";
import { formatCalendarDate } from "@/lib/date";

import {
  useCreateDelegationMutation,
  useDeleteDelegationMutation,
  useListDelegationsQuery,
  useListSubjectTypesQuery,
} from "../approvals.api";
import { delegationSchema } from "../schemas/approvals.schema";
import type { Delegation } from "../types/approvals.types";
import { FormColleague } from "./form-colleague";

const EMPTY = {
  user_id: "",
  delegate_user_id: "",
  starts_on: "",
  ends_on: "",
  subject_types: [] as string[],
  reason: "",
};

/** Administrators may do this for others too. */
const useIsAdmin = () =>
  useSession().permissions["approvals.delegation.manage"] === "all";

function useSubjectName() {
  const { data = [] } = useListSubjectTypesQuery();
  const label = useLabel();
  return {
    subjects: data,
    nameOf: (code: string) =>
      label("subjects", code, data.find((s) => s.code === code)?.name ?? code),
  };
}

function DelegationModal({ onClose }: { onClose: () => void }) {
  const t = useTranslations("approvals.delegation");
  const tv = useTranslations("validation");
  const isAdmin = useIsAdmin();
  const { subjects, nameOf } = useSubjectName();
  const [create, { isLoading }] = useCreateDelegationMutation();
  return (
    <SchemaModal
      title={t("title")}
      description={t("hint")}
      schema={delegationSchema(tv)}
      values={EMPTY}
      save={(body) => create(body)}
      isLoading={isLoading}
      saved={({ starts_on }) =>
        t("added", { date: formatCalendarDate(starts_on) })
      }
      onClose={onClose}
    >
      {(control) => (
        <>
          {isAdmin ? (
            <FormColleague
              control={control}
              name="user_id"
              label={t("user")}
              hint={t("userHint")}
            />
          ) : null}
          <FormColleague
            control={control}
            name="delegate_user_id"
            label={t("delegate")}
            required
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormDatePicker
              control={control}
              name="starts_on"
              label={t("starts_on")}
              required
            />
            <FormDatePicker
              control={control}
              name="ends_on"
              label={t("ends_on")}
              required
            />
          </div>
          <FormMultiSelect
            control={control}
            name="subject_types"
            label={t("types")}
            emptyLabel={t("allTypes")}
            options={subjects.map(({ code }) => ({
              value: code,
              label: nameOf(code),
            }))}
          />
          <FormInput control={control} name="reason" label={t("reason")} />
        </>
      )}
    </SchemaModal>
  );
}

/** Who approves for whom. Those that are over are not listed. */
export function DelegationsTab() {
  const t = useTranslations("approvals.delegation");
  const act = useApiAction();
  const { user } = useSession();
  const isAdmin = useIsAdmin();
  const { nameOf } = useSubjectName();
  const { ask, dialog } = useConfirm();
  const [isAdding, setIsAdding] = useState(false);
  const [remove] = useDeleteDelegationMutation();
  const { data, isLoading, error, refetch } = useListDelegationsQuery();

  const askToEnd = (row: Delegation) =>
    ask({
      title: t("endTitle"),
      description: t("endHint", { name: row.delegate.name }),
      confirmLabel: t("end"),
      isDestructive: true,
      run: () => act(remove(row.id), t("ended")),
    });

  const add = (
    <Button size="sm" onClick={() => setIsAdding(true)}>
      <LuPlus aria-hidden />
      {t("add")}
    </Button>
  );
  const body = () => {
    if (isLoading) return <LoadingSkeleton surface="page" />;
    if (!data) return <ErrorState error={error} onRetry={refetch} />;
    if (data.length === 0) {
      return (
        <EmptyState
          title={t("empty")}
          description={t("emptyHint")}
          action={add}
        />
      );
    }
    return (
      <div className="space-y-3">
        <SectionHeader title={t("list")} actions={add} />
        <SimpleTable
          label={t("list")}
          heads={[
            t("user"),
            t("delegate"),
            t("starts_on"),
            t("ends_on"),
            t("types"),
            t("status"),
          ]}
          rows={data}
          cells={(row) => [
            row.user.name,
            row.delegate.name,
            formatCalendarDate(row.starts_on),
            formatCalendarDate(row.ends_on),
            row.subject_types.map(nameOf).join(", ") || t("allTypes"),
            <StatusBadge key="status" tone={row.is_active ? "success" : "info"}>
              {t(row.is_active ? "active" : "planned")}
            </StatusBadge>,
          ]}
          actions={[
            {
              label: t("end"),
              isDestructive: true,
              isHidden: (row) => !isAdmin && row.user.id !== user?.id,
              onSelect: askToEnd,
            },
          ]}
        />
      </div>
    );
  };
  return (
    <>
      {body()}
      {isAdding ? <DelegationModal onClose={() => setIsAdding(false)} /> : null}
      {dialog}
    </>
  );
}
