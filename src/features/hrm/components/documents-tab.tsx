"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { LuFileText, LuPlus } from "react-icons/lu";

import { DateTime } from "@/components/shared/date-time";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { FilterBar } from "@/components/shared/filter-bar";
import { FormDatePicker } from "@/components/shared/form/form-date-picker";
import { FormFile } from "@/components/shared/form/form-file";
import { FormInput } from "@/components/shared/form/form-input";
import { FormModal } from "@/components/shared/form/form-modal";
import { FormSelect } from "@/components/shared/form/form-select";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { MaskedValue } from "@/components/shared/masked-value";
import { Modal } from "@/components/shared/modal";
import type { RowAction } from "@/components/shared/row-menu";
import { SimpleTable } from "@/components/shared/simple-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { useConfirm } from "@/components/shared/use-confirm";
import { Button } from "@/components/ui/button";
import { useApiAction } from "@/hooks/use-api-action";
import { useCan } from "@/hooks/use-can";
import { formatCalendarDate } from "@/lib/date";
import { applyApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

import {
  useAddDocumentMutation,
  useArchiveDocumentMutation,
  useClearDocumentNumberMutation,
  useLinkDocumentMutation,
  useListDocumentsQuery,
  useListDocumentTypesQuery,
  useListVersionsQuery,
  useReplaceDocumentMutation,
  useRevealDocumentNumberMutation,
} from "../hrm.api";
import { documentSchema, documentValues } from "../schemas/document.schema";
import { isInUse } from "../schemas/employee.schema";
import type { EmployeeDocument, RecordState } from "../types/hrm.types";
import { useReveal } from "../hooks/use-reveal";
import { ExpiryBadge } from "./status";

/** The API looks into the file as well. */
const ACCEPT = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
};
const MAX_MB = 10;

const FIELD_NAMES = [
  ...(["file", "document_type_id", "title"] as const),
  ...(["number", "issued_on", "expires_on"] as const),
];

function DocumentModal({
  employeeId,
  replaces,
  onClose,
}: {
  employeeId: string;
  /** The document that gets a new file. Without it, the form adds one. */
  replaces?: EmployeeDocument;
  onClose: () => void;
}) {
  const t = useTranslations("hrm.documents");
  const th = useTranslations("hrm");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const { data: types = [] } = useListDocumentTypesQuery();
  const [add, adding] = useAddDocumentMutation();
  const [replace, replacing] = useReplaceDocumentMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(documentSchema(types, Boolean(replaces?.number), tv)),
    defaultValues: documentValues(replaces),
  });
  const options = types
    .filter((type) => isInUse(type) || type.id === replaces?.type.id)
    .map(({ id, name }) => ({ value: id, label: name }));

  const submit = handleSubmit(async (body) => {
    setAlert(null);
    const { error } = await (replaces
      ? replace({ id: replaces.id, body })
      : add({ employeeId, body }));
    if (error) {
      setAlert(applyApiError(error, { fields: FIELD_NAMES, setError, t: te }));
      return;
    }
    toast.success(t(replaces ? "replaced" : "added", { title: body.title }));
    onClose();
  });

  return (
    <FormModal
      title={
        replaces ? t("replaceTitle", { title: replaces.title }) : t("addTitle")
      }
      description={replaces ? t("replaceHint") : undefined}
      submitLabel={t(replaces ? "replace" : "add")}
      onClose={onClose}
      onSubmit={submit}
      isLoading={adding.isLoading || replacing.isLoading}
      alert={alert}
    >
      <FormSelect
        control={control}
        name="document_type_id"
        label={t("fields.document_type_id")}
        options={options}
        required
      />
      <FormInput
        control={control}
        name="title"
        label={t("fields.title")}
        autoComplete="off"
        required
      />
      <FormFile
        control={control}
        name="file"
        label={t("fields.file")}
        accept={ACCEPT}
        maxSizeMb={MAX_MB}
        types={t("types")}
        required
      />
      <FormInput
        control={control}
        name="number"
        label={t("fields.number")}
        hint={
          replaces?.number
            ? th("org.keepNumber", { value: replaces.number })
            : undefined
        }
        autoComplete="off"
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <FormDatePicker
          control={control}
          name="issued_on"
          label={t("fields.issued_on")}
        />
        <FormDatePicker
          control={control}
          name="expires_on"
          label={t("fields.expires_on")}
        />
      </div>
    </FormModal>
  );
}

function PreviewModal({
  document,
  url,
  onClose,
}: {
  document: EmployeeDocument;
  url: string;
  onClose: () => void;
}) {
  return (
    <Modal
      open
      onOpenChange={onClose}
      title={document.title}
      description={document.file_name}
      className="sm:max-w-4xl"
    >
      {document.content_type === "application/pdf" ? (
        <iframe
          src={url}
          title={document.title}
          className="h-[70vh] w-full rounded-lg border"
        />
      ) : (
        <div className="relative h-[70vh] w-full">
          {/* The link works for five minutes, so there is nothing to cache. */}
          <Image
            src={url}
            alt={document.title}
            fill
            unoptimized
            className="object-contain"
          />
        </div>
      )}
    </Modal>
  );
}

/** Opens documents. Each look and each download asks for a new link. */
function useOpenDocument() {
  const t = useTranslations("hrm.documents");
  const [link] = useLinkDocumentMutation();
  const [preview, setPreview] = useState<{
    document: EmployeeDocument;
    url: string;
  } | null>(null);

  const linkTo = async (id: string, use: "view" | "download") => {
    const { data } = await link({ id, use });
    if (!data) toast.error(t("openFailed"));
    return data?.url;
  };
  return {
    view: async (document: EmployeeDocument) => {
      const url = await linkTo(document.id, "view");
      if (url) setPreview({ document, url });
    },
    download: async ({ id }: EmployeeDocument) => {
      const url = await linkTo(id, "download");
      // The answer is an attachment, so the page stays.
      if (url) window.location.assign(url);
    },
    preview: preview ? (
      <PreviewModal {...preview} onClose={() => setPreview(null)} />
    ) : null,
  };
}

function VersionsModal({
  document,
  onClose,
}: {
  document: EmployeeDocument;
  onClose: () => void;
}) {
  const t = useTranslations("hrm.documents");
  const { data, isLoading, error, refetch } = useListVersionsQuery(document.id);
  const { view, download, preview } = useOpenDocument();
  return (
    <Modal
      open
      onOpenChange={onClose}
      title={t("versionsTitle", { title: document.title })}
    >
      {isLoading ? <LoadingSkeleton /> : null}
      {!isLoading && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : null}
      <ul className="divide-y">
        {data?.map((row) => (
          <li
            key={row.id}
            className="flex flex-wrap items-center justify-between gap-3 py-3"
          >
            <div className="min-w-0 text-sm">
              <p className="font-semibold">
                {t("version", { number: row.version })}
              </p>
              <p className="text-xs break-all text-muted-foreground">
                {row.file_name} · <DateTime value={row.created_at} />
                {row.uploaded_by
                  ? ` ${t("by", { name: row.uploaded_by })}`
                  : null}
              </p>
            </div>
            <div className="flex gap-2">
              {row.can_preview ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void view(row)}
                >
                  {t("view")}
                </Button>
              ) : null}
              <Button
                variant="outline"
                size="sm"
                onClick={() => void download(row)}
              >
                {t("download")}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {preview}
    </Modal>
  );
}

export function DocumentsTab({ employeeId }: { employeeId: string }) {
  const t = useTranslations("hrm");
  const can = useCan();
  const canManage = can("hrm.document.manage");
  const canSeeNumbers = can("hrm.employee.sensitive.read");
  const act = useApiAction();
  const show = useReveal();
  const { ask, dialog } = useConfirm();
  const { view, download, preview } = useOpenDocument();
  const [state, setState] = useState<RecordState>("active");
  const [form, setForm] = useState<{ replaces?: EmployeeDocument } | null>(
    null
  );
  const [versionsOf, setVersionsOf] = useState<EmployeeDocument | null>(null);
  const [archive] = useArchiveDocumentMutation();
  const [reveal] = useRevealDocumentNumberMutation();
  const [clearNumber] = useClearDocumentNumberMutation();
  const { data, isLoading, error, refetch } = useListDocumentsQuery({
    employeeId,
    state,
  });

  const isArchived = (row: EmployeeDocument) => row.archived_at !== null;
  const actions: RowAction<EmployeeDocument>[] = [
    {
      label: t("documents.view"),
      onSelect: (row) => void view(row),
      isHidden: (row) => !row.can_preview,
    },
    {
      label: t("documents.download"),
      onSelect: (row) => void download(row),
    },
    {
      label: t("documents.versions"),
      onSelect: setVersionsOf,
      isHidden: (row) => row.version === 1,
    },
    {
      label: t("documents.replace"),
      onSelect: (row) => setForm({ replaces: row }),
      isHidden: (row) => !canManage || isArchived(row),
    },
    {
      label: t("clearNumber.confirm"),
      isDestructive: true,
      isHidden: (row) => !canManage || !canSeeNumbers || !row.number,
      onSelect: ({ id }) => {
        const label = t("documents.fields.number");
        ask({
          title: t("clearNumber.title", { label }),
          description: t("clearNumber.description"),
          confirmLabel: t("clearNumber.confirm"),
          isDestructive: true,
          run: () => act(clearNumber(id), t("clearNumber.done", { label })),
        });
      },
    },
    {
      label: t("archive"),
      isDestructive: true,
      isHidden: (row) => !canManage || isArchived(row),
      onSelect: ({ id, title }) =>
        ask({
          title: t("documents.archiveTitle", { title }),
          description: t("documents.archiveHint"),
          confirmLabel: t("archive"),
          isDestructive: true,
          run: () =>
            act(archive({ id }), t("documents.archivedDone", { title })),
        }),
    },
    {
      label: t("restore"),
      isHidden: (row) => !canManage || !isArchived(row),
      onSelect: ({ id, title }) =>
        void act(
          archive({ id, isRestore: true }),
          t("documents.restoredDone", { title })
        ),
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterBar
          hasSearch={false}
          values={state === "active" ? {} : { state }}
          onChange={(changes) =>
            setState((changes.state ?? "active") as RecordState)
          }
          filters={[
            {
              key: "state",
              label: t("status"),
              allLabel: t("states.active"),
              options: [
                { value: "archived", label: t("states.archived") },
                { value: "all", label: t("states.all") },
              ],
            },
          ]}
        />
        {canManage ? (
          <Button onClick={() => setForm({})}>
            <LuPlus aria-hidden />
            {t("documents.add")}
          </Button>
        ) : null}
      </div>
      {isLoading ? <LoadingSkeleton surface="page" /> : null}
      {!isLoading && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : null}
      {data?.length === 0 ? (
        <EmptyState icon={LuFileText} title={t("documents.empty")} />
      ) : null}
      {data?.length ? (
        <SimpleTable
          label={t("employee.documents")}
          heads={[
            t("documents.columns.title"),
            t("documents.columns.type"),
            t("documents.columns.number"),
            t("documents.columns.expiry"),
            t("documents.columns.added"),
          ]}
          rows={data}
          actions={actions}
          menuLabel={(row) => t("org.menuOf", { name: row.title })}
          cells={(row) => [
            <div key="title">
              <span className="flex items-center gap-2 font-medium">
                {row.title}
                {row.archived_at ? (
                  <StatusBadge tone="neutral">{t("archived")}</StatusBadge>
                ) : null}
              </span>
              <span className="block text-xs text-muted-foreground">
                {row.file_name}
              </span>
            </div>,
            row.type.name,
            <MaskedValue
              key="number"
              label={t("documents.fields.number")}
              value={row.number}
              onReveal={canSeeNumbers ? () => show(reveal(row.id)) : undefined}
            />,
            <span key="expiry" className="flex flex-wrap items-center gap-2">
              <ExpiryBadge document={row} />
              {row.expires_on ? (
                <span className="text-xs text-muted-foreground">
                  {formatCalendarDate(row.expires_on)}
                </span>
              ) : null}
            </span>,
            <DateTime key="added" value={row.created_at} format="date" />,
          ]}
        />
      ) : null}
      {form ? (
        <DocumentModal
          employeeId={employeeId}
          replaces={form.replaces}
          onClose={() => setForm(null)}
        />
      ) : null}
      {versionsOf ? (
        <VersionsModal
          document={versionsOf}
          onClose={() => setVersionsOf(null)}
        />
      ) : null}
      {preview}
      {dialog}
    </>
  );
}
