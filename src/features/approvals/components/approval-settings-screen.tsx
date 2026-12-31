"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { LuPlus } from "react-icons/lu";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { FormAlert } from "@/components/shared/form/form-alert";
import { FormInput } from "@/components/shared/form/form-input";
import { FormSwitch } from "@/components/shared/form/form-switch";
import { FilterBar } from "@/components/shared/filter-bar";
import { LoadingButton } from "@/components/shared/loading-button";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { ProgressSteps } from "@/components/shared/progress-steps";
import { SectionCard } from "@/components/shared/section-card";
import { SimpleTable } from "@/components/shared/simple-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { useSession } from "@/components/providers/session-provider";
import { FormEmployee } from "@/features/hrm/components/form-person";
import { useLabel } from "@/hooks/use-label";
import { applyApiError } from "@/lib/error-messages";
import { formatMoney } from "@/lib/money";
import { toast } from "@/lib/toast";

import {
  useGetApprovalSettingsQuery,
  useListSubjectTypesQuery,
  useListWorkflowsQuery,
  useTestWorkflowMutation,
  useUpdateApprovalSettingsMutation,
} from "../approvals.api";
import {
  settingsSchema,
  settingsValues,
  testSchema,
} from "../schemas/approvals.schema";
import type {
  ApprovalSettings,
  Conditions,
  Workflow,
} from "../types/approvals.types";
import { WorkflowModal } from "./workflow-modal";

/** The conditions in a few words. */
function useConditionText() {
  const t = useTranslations("approvals.settings");
  return (conditions: Conditions) => {
    const count = (
      key: "countDepartments" | "countBranches" | "countEntities",
      ids: string[]
    ) => (ids.length ? [t(key, { count: ids.length })] : []);
    const { amount_min: min, amount_max: max } = conditions;
    return (
      [
        ...count("countDepartments", conditions.department_ids),
        ...count("countBranches", conditions.branch_ids),
        ...count("countEntities", conditions.legal_entity_ids),
        ...(min === null ? [] : [t("from", { amount: formatMoney(min) })]),
        ...(max === null ? [] : [t("upTo", { amount: formatMoney(max) })]),
      ].join(", ") || t("everything")
    );
  };
}

/** Tries a request without sending it. */
function TestCard({ subjectType }: { subjectType: string }) {
  const t = useTranslations("approvals.settings");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const [test, { data, isLoading }] = useTestWorkflowMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(testSchema(tv)),
    defaultValues: { employee_id: "", amount: "" },
  });
  const run = handleSubmit(async (values) => {
    setAlert(null);
    const { error } = await test({ subject_type: subjectType, ...values });
    if (error) {
      setAlert(
        applyApiError(error, {
          fields: ["employee_id", "amount"],
          setError,
          t: te,
        })
      );
    }
  });
  return (
    <SectionCard title={t("test")} description={t("testHint")}>
      <form onSubmit={run} noValidate className="space-y-5">
        <FormAlert message={alert} />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormEmployee
            control={control}
            name="employee_id"
            label={t("employee")}
            required
          />
          <FormInput
            control={control}
            name="amount"
            label={t("amount")}
            inputMode="decimal"
          />
        </div>
        <LoadingButton type="submit" variant="outline" isLoading={isLoading}>
          {t("run")}
        </LoadingButton>
      </form>
      {data && !alert ? (
        <div role="status" className="space-y-3 border-t pt-5">
          <p className="text-sm font-semibold">
            {t("picks", { name: data.workflow_name })}
          </p>
          <ProgressSteps
            orientation="vertical"
            label={t("steps")}
            current={-1}
            steps={data.steps.map((step) => ({
              label: step.people.map(({ name }) => name).join(", "),
              detail:
                step.people.length > 1 ? t(`modes.${step.mode}`) : undefined,
            }))}
          />
        </div>
      ) : null}
    </SectionCard>
  );
}

function GeneralForm({ settings }: { settings: ApprovalSettings }) {
  const t = useTranslations("approvals.settings");
  const tc = useTranslations("common");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const [save, { isLoading }] = useUpdateApprovalSettingsMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(settingsSchema(tv)),
    defaultValues: settingsValues(settings),
  });
  const submit = handleSubmit(async (values) => {
    setAlert(null);
    const { error } = await save(values);
    if (error) {
      setAlert(
        applyApiError(error, {
          fields: ["reminder_hours", "escalation_hours"],
          setError,
          t: te,
        })
      );
    } else toast.success(t("savedSettings"));
  });
  return (
    <SectionCard title={t("general")} description={t("hoursHint")}>
      <form onSubmit={submit} noValidate>
        <FieldGroup className="gap-5">
          <FormAlert message={alert} />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormInput
              control={control}
              name="reminder_hours"
              label={t("reminder")}
              inputMode="numeric"
              required
            />
            <FormInput
              control={control}
              name="escalation_hours"
              label={t("escalation")}
              inputMode="numeric"
              required
            />
          </div>
          <FormSwitch
            control={control}
            name="email_notifications"
            label={t("email")}
            hint={t("emailHint")}
          />
          <LoadingButton
            type="submit"
            isLoading={isLoading}
            className="self-start"
          >
            {tc("save")}
          </LoadingButton>
        </FieldGroup>
      </form>
    </SectionCard>
  );
}

function Workflows({ all }: { all: Workflow[] }) {
  const t = useTranslations("approvals.settings");
  const label = useLabel();
  const describe = useConditionText();
  const hasEmployees = useSession().modules.includes("hrm");
  const { data: subjects = [] } = useListSubjectTypesQuery();
  const [picked, setPicked] = useState<string>();
  const [editing, setEditing] = useState<{ workflow?: Workflow } | null>(null);
  const subject = picked ?? subjects[0]?.code;
  if (!subject) {
    return (
      <EmptyState title={t("noSubjects")} description={t("noSubjectsHint")} />
    );
  }
  const rows = all
    .filter(({ subject_type }) => subject_type === subject)
    .toSorted(
      (a, b) =>
        Number(a.is_default) - Number(b.is_default) || b.priority - a.priority
    );
  return (
    <>
      <FilterBar
        hasSearch={false}
        values={{ subject }}
        onChange={({ subject: next }) => setPicked(next ?? undefined)}
        filters={[
          {
            key: "subject",
            label: t("subject"),
            isRequired: true,
            options: subjects.map(({ code, name }) => ({
              value: code,
              label: label("subjects", code, name),
            })),
          },
        ]}
      />
      <SectionCard
        title={t("workflows")}
        description={t("workflowsHint")}
        actions={
          <Button size="sm" onClick={() => setEditing({})}>
            <LuPlus aria-hidden />
            {t("add")}
          </Button>
        }
      >
        <SimpleTable
          className="shadow-none"
          label={t("workflows")}
          heads={[
            t("name"),
            t("priority"),
            t("conditions"),
            t("stepsColumn"),
            t("status"),
          ]}
          rows={rows}
          cells={(row) => [
            <span key="name" className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{row.name}</span>
              {row.is_default ? (
                <Badge variant="outline">{t("default")}</Badge>
              ) : null}
            </span>,
            row.priority,
            describe(row.conditions),
            row.steps.length,
            <StatusBadge key="status" tone={row.active ? "success" : "neutral"}>
              {t(row.active ? "active" : "inactive")}
            </StatusBadge>,
          ]}
          actions={[
            {
              label: t("edit"),
              onSelect: (workflow) => setEditing({ workflow }),
            },
          ]}
        />
      </SectionCard>
      {hasEmployees ? <TestCard key={subject} subjectType={subject} /> : null}
      {editing ? (
        <WorkflowModal
          subjectType={subject}
          workflow={editing.workflow}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}

export function ApprovalSettingsScreen() {
  const tp = useTranslations("pages.approvalSettings");
  const workflows = useListWorkflowsQuery();
  const subjects = useListSubjectTypesQuery();
  const settings = useGetApprovalSettingsQuery();
  const failed = [workflows, subjects, settings].find(({ error }) => error);
  return (
    <>
      <PageHeader title={tp("title")} description={tp("description")} />
      {workflows.data && subjects.data && settings.data ? (
        <>
          <Workflows all={workflows.data} />
          <GeneralForm settings={settings.data} />
        </>
      ) : failed ? (
        <ErrorState error={failed.error} onRetry={failed.refetch} />
      ) : (
        <LoadingSkeleton surface="page" />
      )}
    </>
  );
}
