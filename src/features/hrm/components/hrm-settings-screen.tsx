"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { Route } from "next";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { useForm, useWatch, type Control } from "react-hook-form";
import { LuPlus } from "react-icons/lu";

import { Code } from "@/components/shared/code";
import { DetailsList } from "@/components/shared/details-list";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { FormAlert } from "@/components/shared/form/form-alert";
import { FormInput } from "@/components/shared/form/form-input";
import { FormModal } from "@/components/shared/form/form-modal";
import { FormSelect } from "@/components/shared/form/form-select";
import { FormSwitch } from "@/components/shared/form/form-switch";
import { FormTextarea } from "@/components/shared/form/form-textarea";
import { LoadingButton } from "@/components/shared/loading-button";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { NavTabs } from "@/components/shared/nav-tabs";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { SimpleTable } from "@/components/shared/simple-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { useConfirm } from "@/components/shared/use-confirm";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { useApiAction } from "@/hooks/use-api-action";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

import {
  useArchiveSettingMutation,
  useGetHrmSettingsQuery,
  useListCustomFieldsQuery,
  useListDocumentTypesQuery,
  useSaveCustomFieldMutation,
  useSaveDocumentTypeMutation,
  useUpdateHrmSettingsMutation,
} from "../hrm.api";
import {
  codePatternSchema,
  customFieldSchema,
  customFieldValues,
  documentTypeSchema,
  documentTypeValues,
  probationSchema,
  probationValues,
} from "../schemas/settings.schema";
import {
  CUSTOM_FIELD_TYPES,
  HRM_SETTINGS_TABS,
  type HrmSettingsTab,
  type CustomField,
  type CustomFieldInput,
  type DocumentType,
  type HrmSettings,
  type HrmSettingsInput,
} from "../types/hrm.types";

/** The API saves all settings at once, and each form shows some of them. */
const toInput = ({
  next_employee_code: _next,
  document_max_bytes: _max,
  ...input
}: HrmSettings): HrmSettingsInput => input;

function CodeForm({ settings }: { settings: HrmSettings }) {
  const t = useTranslations("hrm.settings");
  const tc = useTranslations("hrm");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const [save, { isLoading }] = useUpdateHrmSettingsMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(codePatternSchema(tv)),
    defaultValues: {
      employee_code_pattern: settings.employee_code_pattern,
      email_document_reminders: settings.email_document_reminders,
    },
  });
  const submit = handleSubmit(async (body) => {
    setAlert(null);
    const { error } = await save({ ...toInput(settings), ...body });
    if (error) {
      setAlert(
        applyApiError(error, {
          fields: ["employee_code_pattern"],
          setError,
          t: te,
        })
      );
      return;
    }
    toast.success(t("saved"));
  });
  return (
    <form onSubmit={submit} noValidate className="max-w-3xl space-y-4">
      <FormAlert message={alert} />
      <SectionCard title={t("codeTitle")} description={t("codeHint")}>
        <FieldGroup className="gap-5">
          <FormInput
            control={control}
            name="employee_code_pattern"
            label={t("pattern")}
            hint={t("patternHint")}
            autoComplete="off"
            required
          />
          <DetailsList
            items={[
              {
                label: t("nextCode"),
                value: <Code>{settings.next_employee_code}</Code>,
              },
            ]}
          />
        </FieldGroup>
      </SectionCard>
      <SectionCard title={t("reminders")}>
        <FormSwitch
          control={control}
          name="email_document_reminders"
          label={t("emailReminders")}
          hint={t("emailHint")}
        />
      </SectionCard>
      <LoadingButton type="submit" isLoading={isLoading}>
        {tc("save")}
      </LoadingButton>
    </form>
  );
}

const PROBATION_FIELDS = [
  "probation_months",
  "probation_extension_months",
  "confirmation_reminder_days",
  "contract_reminder_days",
] as const;

function ProbationForm({ settings }: { settings: HrmSettings }) {
  const t = useTranslations("hrm.settings");
  const tc = useTranslations("hrm");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const [save, { isLoading }] = useUpdateHrmSettingsMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(probationSchema(tv)),
    defaultValues: probationValues(settings),
  });
  const submit = handleSubmit(async (body) => {
    setAlert(null);
    const { error } = await save({ ...toInput(settings), ...body });
    if (error) {
      setAlert(
        applyApiError(error, {
          fields: [...PROBATION_FIELDS],
          setError,
          t: te,
        })
      );
    } else toast.success(t("saved"));
  });
  const field = (name: (typeof PROBATION_FIELDS)[number], hint: string) => (
    <FormInput
      control={control}
      name={name}
      label={t(name)}
      hint={hint}
      required={name.startsWith("probation")}
    />
  );
  return (
    <form onSubmit={submit} noValidate className="max-w-3xl space-y-4">
      <FormAlert message={alert} />
      <SectionCard title={t("probationTitle")} description={t("probationHint")}>
        <div className="grid gap-5 sm:grid-cols-2">
          {field("probation_months", t("statutory"))}
          {field("probation_extension_months", t("statutory"))}
        </div>
      </SectionCard>
      <SectionCard title={t("remindersEnd")}>
        <div className="grid gap-5 sm:grid-cols-2">
          {field("confirmation_reminder_days", t("reminderHint"))}
          {field("contract_reminder_days", t("reminderHint"))}
        </div>
      </SectionCard>
      <LoadingButton type="submit" isLoading={isLoading}>
        {tc("save")}
      </LoadingButton>
    </form>
  );
}

function SettingsTab({
  form: Form,
}: {
  form: (props: { settings: HrmSettings }) => ReactNode;
}) {
  const { data, isLoading, error, refetch } = useGetHrmSettingsQuery();
  if (isLoading) return <LoadingSkeleton surface="page" />;
  if (!data) return <ErrorState error={error} onRetry={refetch} />;
  return <Form settings={data} />;
}

interface SettingRow {
  id: string;
  archived_at: string | null;
}

interface SettingListProps<T extends SettingRow> {
  kind: "custom-fields" | "document-types";
  title: string;
  addLabel: string;
  query: {
    data?: T[];
    isLoading: boolean;
    error?: unknown;
    refetch: () => void;
  };
  nameOf: (row: T) => string;
  heads: string[];
  cells: (row: T) => ReactNode[];
  emptyTitle: string;
  form: (row: T | undefined, onClose: () => void) => ReactNode;
}

/** A short list that is changed in dialogs. Archived rows are at the end. */
function SettingList<T extends SettingRow>({
  kind,
  title,
  addLabel,
  query,
  nameOf,
  heads,
  cells,
  emptyTitle,
  form,
}: SettingListProps<T>) {
  const t = useTranslations("hrm");
  const act = useApiAction();
  const { ask, dialog } = useConfirm();
  const [archive] = useArchiveSettingMutation();
  const [editing, setEditing] = useState<{ row?: T } | null>(null);
  const isArchived = (row: T) => row.archived_at !== null;
  const actions = [
    {
      label: t("edit"),
      isHidden: isArchived,
      onSelect: (row: T) => setEditing({ row }),
    },
    {
      label: t("archive"),
      isDestructive: true,
      isHidden: isArchived,
      onSelect: (row: T) =>
        ask({
          title: t("org.archiveTitle", { name: nameOf(row) }),
          description: t("org.archiveHint"),
          confirmLabel: t("archive"),
          isDestructive: true,
          run: () =>
            act(
              archive({ kind, id: row.id }),
              t("org.archivedDone", { name: nameOf(row) })
            ),
        }),
    },
    {
      label: t("restore"),
      isHidden: (row: T) => !isArchived(row),
      onSelect: (row: T) =>
        void act(
          archive({ kind, id: row.id, isRestore: true }),
          t("org.restoredDone", { name: nameOf(row) })
        ),
    },
  ];
  if (query.isLoading) return <LoadingSkeleton surface="page" />;
  if (!query.data)
    return <ErrorState error={query.error} onRetry={query.refetch} />;
  const rows = query.data.toSorted(
    (a, b) => Number(isArchived(a)) - Number(isArchived(b))
  );
  return (
    <>
      <div className="flex justify-end">
        <Button onClick={() => setEditing({})}>
          <LuPlus aria-hidden />
          {addLabel}
        </Button>
      </div>
      {rows.length === 0 ? (
        <EmptyState title={emptyTitle} />
      ) : (
        <SimpleTable
          label={title}
          heads={[t("settings.label"), ...heads]}
          rows={rows}
          actions={actions}
          menuLabel={(row) => t("org.menuOf", { name: nameOf(row) })}
          cells={(row) => [
            <span key="name" className="flex items-center gap-2 font-medium">
              {nameOf(row)}
              {isArchived(row) ? (
                <StatusBadge tone="neutral">{t("archived")}</StatusBadge>
              ) : null}
            </span>,
            ...cells(row),
          ]}
        />
      )}
      {editing ? form(editing.row, () => setEditing(null)) : null}
      {dialog}
    </>
  );
}

type FieldFormValues = ReturnType<typeof customFieldValues>;

/** Only a choice from a list has options. */
function OptionsField({
  control,
}: {
  control: Control<FieldFormValues, unknown, CustomFieldInput>;
}) {
  const t = useTranslations("hrm.settings");
  const type = useWatch({ control, name: "type" });
  return type === "select" ? (
    <FormTextarea
      control={control}
      name="options"
      label={t("options")}
      hint={t("optionsHint")}
      rows={4}
      required
    />
  ) : null;
}

function CustomFieldModal({
  row,
  onClose,
}: {
  row?: CustomField;
  onClose: () => void;
}) {
  const t = useTranslations("hrm.settings");
  const tc = useTranslations("hrm");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const [save, { isLoading }] = useSaveCustomFieldMutation();
  const { control, handleSubmit, setError } = useForm<
    FieldFormValues,
    unknown,
    CustomFieldInput
  >({
    resolver: zodResolver(customFieldSchema(tv)),
    defaultValues: customFieldValues(row),
  });
  const submit = handleSubmit(async ({ type, options, ...values }) => {
    setAlert(null);
    const body = {
      ...values,
      options: type === "select" ? options : [],
      // The type is fixed once people have filled it in.
      ...(row ? {} : { type }),
    };
    const { error } = await save({ id: row?.id, body });
    if (error) {
      setAlert(
        applyApiError(error, {
          fields: ["label", "type", "options", "section", "sort"],
          setError,
          t: te,
        })
      );
      return;
    }
    toast.success(t(row ? "updated" : "created", { name: values.label }));
    onClose();
  });
  return (
    <FormModal
      title={t(row ? "editField" : "addField")}
      submitLabel={tc(row ? "save" : "add")}
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      <FormInput
        control={control}
        name="label"
        label={t("label")}
        autoComplete="off"
        required
      />
      <FormSelect
        control={control}
        name="type"
        label={t("type")}
        hint={t("typeHint")}
        options={CUSTOM_FIELD_TYPES.map((value) => ({
          value,
          label: t(`fieldTypes.${value}`),
        }))}
        disabled={Boolean(row)}
        required
      />
      <OptionsField control={control} />
      <FormInput
        control={control}
        name="section"
        label={t("section")}
        hint={t("sectionHint")}
        autoComplete="off"
      />
      <FormInput
        control={control}
        name="sort"
        label={t("sort")}
        inputMode="numeric"
        autoComplete="off"
      />
      <FormSwitch control={control} name="required" label={t("required")} />
    </FormModal>
  );
}

function CustomFieldsTab() {
  const t = useTranslations("hrm.settings");
  const query = useListCustomFieldsQuery();
  return (
    <SettingList
      kind="custom-fields"
      title={t("fields")}
      addLabel={t("addField")}
      emptyTitle={t("noFields")}
      query={query}
      nameOf={(row) => row.label}
      heads={[t("type"), t("section"), t("required"), t("sort")]}
      cells={(row) => [
        t(`fieldTypes.${row.type}`),
        row.section || "–",
        t(row.required ? "required" : "optional"),
        row.sort,
      ]}
      form={(row, onClose) => <CustomFieldModal row={row} onClose={onClose} />}
    />
  );
}

function DocumentTypeModal({
  row,
  onClose,
}: {
  row?: DocumentType;
  onClose: () => void;
}) {
  const t = useTranslations("hrm.settings");
  const tc = useTranslations("hrm");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const [save, { isLoading }] = useSaveDocumentTypeMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(documentTypeSchema(tv)),
    defaultValues: documentTypeValues(row),
  });
  const submit = handleSubmit(async (body) => {
    setAlert(null);
    const { error } = await save({ id: row?.id, body });
    if (error) {
      setAlert(
        applyApiError(error, {
          fields: ["name", "reminder_days"],
          setError,
          t: te,
        })
      );
      return;
    }
    toast.success(t(row ? "updated" : "created", { name: body.name }));
    onClose();
  });
  return (
    <FormModal
      title={t(row ? "editType" : "addType")}
      submitLabel={tc(row ? "save" : "add")}
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      <FormInput
        control={control}
        name="name"
        label={t("label")}
        autoComplete="off"
        required
      />
      <FormSwitch
        control={control}
        name="requires_number"
        label={t("requires_number")}
      />
      <FormSwitch
        control={control}
        name="requires_expiry"
        label={t("requires_expiry")}
      />
      <FormInput
        control={control}
        name="reminder_days"
        label={t("reminder_days")}
        hint={t("reminderHint")}
        autoComplete="off"
      />
    </FormModal>
  );
}

function DocumentTypesTab() {
  const t = useTranslations("hrm.settings");
  const tc = useTranslations("hrm.employee");
  const query = useListDocumentTypesQuery();
  return (
    <SettingList
      kind="document-types"
      title={t("types")}
      addLabel={t("addType")}
      emptyTitle={t("types")}
      query={query}
      nameOf={(row) => row.name}
      heads={[t("requires_number"), t("requires_expiry"), t("reminderColumn")]}
      cells={(row) => [
        tc(row.requires_number ? "yes" : "no"),
        tc(row.requires_expiry ? "yes" : "no"),
        row.reminder_days.length > 0
          ? t("days", { days: row.reminder_days.join(", ") })
          : t("never"),
      ]}
      form={(row, onClose) => <DocumentTypeModal row={row} onClose={onClose} />}
    />
  );
}

const TABS: Record<HrmSettingsTab, () => ReactNode> = {
  "employee-code": () => <SettingsTab form={CodeForm} />,
  probation: () => <SettingsTab form={ProbationForm} />,
  "custom-fields": CustomFieldsTab,
  "document-types": DocumentTypesTab,
};

export function HrmSettingsScreen({ tab }: { tab: HrmSettingsTab }) {
  const t = useTranslations("hrm.settings");
  const tp = useTranslations("pages.hrmSettings");
  const Tab = TABS[tab];
  return (
    <>
      <PageHeader title={tp("title")} description={tp("description")} />
      <NavTabs
        label={t("tabs")}
        tabs={HRM_SETTINGS_TABS.map(({ slug, label }) => ({
          href: `/app/hrm/settings/${slug}` as Route,
          label: t(label),
        }))}
      />
      <Tab />
    </>
  );
}
