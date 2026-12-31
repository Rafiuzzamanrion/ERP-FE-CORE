"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { LuDownload, LuInfo, LuRefreshCw } from "react-icons/lu";

import { Code } from "@/components/shared/code";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/data-table";
import {
  filterRules,
  useTableParams,
} from "@/components/shared/data-table/use-table-params";
import { DateTime } from "@/components/shared/date-time";
import { ErrorState } from "@/components/shared/error-state";
import { FilterBar } from "@/components/shared/filter-bar";
import { FormAlert } from "@/components/shared/form/form-alert";
import { FormFile } from "@/components/shared/form/form-file";
import { LoadingButton } from "@/components/shared/loading-button";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ProgressSteps } from "@/components/shared/progress-steps";
import { SectionCard } from "@/components/shared/section-card";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { useConfirm } from "@/components/shared/use-confirm";
import { useSocketEvent } from "@/components/providers/socket-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useApiAction } from "@/hooks/use-api-action";
import { useCan } from "@/hooks/use-can";
import { useLabel } from "@/hooks/use-label";
import { applyApiError, errorKey, toApiError } from "@/lib/error-messages";
import { baseApi } from "@/redux/base-api";
import { useAppDispatch } from "@/redux/hooks";

import {
  useCheckImportMutation,
  useDownloadImportErrorsMutation,
  useDownloadImportTemplateMutation,
  useGetImportQuery,
  useListImportRowsQuery,
  useListImportsQuery,
  useStartImportMutation,
  useUploadImportMutation,
} from "../hrm.api";
import { importSchema } from "../schemas/import.schema";
import {
  IMPORT_LEVELS,
  type EmployeeImport,
  type ImportProgress,
  type ImportRow,
} from "../types/hrm.types";

const PAGE = "/app/hrm/employees/import";
const importHref = (id: string) => `${PAGE}/${id}` as Route;
/** The API has its own limit, and says so. This one is the usual setting. */
const MAX_MB = 5;
const ACCEPT = {
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
    ".xlsx",
  ],
  "text/csv": [".csv"],
};
/** In case a message of the socket is lost. */
const POLL_MS = 5000;

function Steps({ current }: { current: number }) {
  const t = useTranslations("hrm.import.steps");
  return (
    <ProgressSteps
      label={t("label")}
      current={current}
      steps={(["download", "upload", "check", "import"] as const).map(
        (step) => ({ label: t(step) })
      )}
    />
  );
}

/** The pages below this one are only for people who may import. */
function Allowed({ children }: { children: ReactNode }) {
  const t = useTranslations("hrm");
  if (useCan()("hrm.employee.import")) return children;
  return (
    <ErrorState
      title={t("import.notAllowed")}
      action={
        <Button variant="outline" asChild>
          <Link href="/app/hrm/employees">{t("employees.backToList")}</Link>
        </Button>
      }
    />
  );
}

const TONES: Record<EmployeeImport["status"], StatusTone> = {
  uploaded: "info",
  validated: "info",
  importing: "warning",
  done: "success",
  failed: "destructive",
};

function ImportStatusBadge({ status }: { status: EmployeeImport["status"] }) {
  const t = useTranslations("hrm.import.status");
  return <StatusBadge tone={TONES[status]}>{t(status)}</StatusBadge>;
}

// --- The first page: template, upload, and what was imported before -----------------------

function TemplateCard() {
  const t = useTranslations("hrm.import");
  const act = useApiAction();
  const [download, { isLoading }] = useDownloadImportTemplateMutation();
  return (
    <SectionCard title={t("templateTitle")} description={t("templateHint")}>
      <LoadingButton
        variant="outline"
        isLoading={isLoading}
        onClick={() => void act(download(), t("downloaded"))}
      >
        <LuDownload aria-hidden />
        {t("template")}
      </LoadingButton>
    </SectionCard>
  );
}

function UploadCard() {
  const t = useTranslations("hrm.import");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const router = useRouter();
  const [alert, setAlert] = useState<string | null>(null);
  const [upload, { isLoading }] = useUploadImportMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(importSchema(tv)),
    defaultValues: { file: null as File | null },
  });
  /** Which columns are wrong, when that is the reason. */
  const explain = (error: unknown) => {
    const { code, errors } = toApiError(error);
    if (code !== "IMPORT_COLUMNS") {
      return applyApiError(error, { fields: ["file"], setError, t: te });
    }
    const lines = (["missing", "unknown", "repeated"] as const).flatMap(
      (kind) => {
        const names = errors
          .filter(({ field }) => field === kind)
          .map(({ message }) => message);
        return names.length ? [t(kind, { names: names.join(", ") })] : [];
      }
    );
    return [te(code), ...lines].join(" ");
  };
  const submit = handleSubmit(async ({ file }) => {
    setAlert(null);
    const { data, error } = await upload(file);
    if (data) router.push(importHref(data.id));
    else setAlert(explain(error));
  });
  return (
    <SectionCard title={t("uploadTitle")} description={t("uploadHint")}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormAlert message={alert} />
        <FormFile
          control={control}
          name="file"
          label={t("file")}
          accept={ACCEPT}
          types={t("types")}
          maxSizeMb={MAX_MB}
          required
        />
        <LoadingButton type="submit" isLoading={isLoading}>
          {t("upload")}
        </LoadingButton>
      </form>
    </SectionCard>
  );
}

function History() {
  const t = useTranslations("hrm.import");
  const params = useTableParams();
  const { page, limit } = params;
  const { data, isLoading, isFetching, error, refetch } = useListImportsQuery(
    { page, limit },
    { refetchOnMountOrArgChange: true }
  );
  const columns = useMemo(
    (): DataTableColumn<EmployeeImport>[] => [
      {
        id: "file",
        header: t("historyColumns.file"),
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <Button variant="link" className="h-auto p-0" asChild>
            <Link href={importHref(original.id)}>{original.file_name}</Link>
          </Button>
        ),
      },
      {
        id: "status",
        header: t("historyColumns.status"),
        cell: ({ row: { original } }) => (
          <ImportStatusBadge status={original.status} />
        ),
      },
      {
        id: "rows",
        header: t("historyColumns.rows"),
        cell: ({ row: { original } }) =>
          `${original.valid_rows} / ${original.total_rows}`,
      },
      {
        id: "by",
        header: t("historyColumns.by"),
        cell: ({ row: { original } }) => original.created_by ?? "–",
      },
      {
        id: "at",
        header: t("historyColumns.at"),
        cell: ({ row: { original } }) => (
          <DateTime value={original.created_at} />
        ),
      },
    ],
    [t]
  );
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{t("history")}</h2>
      <DataTable
        label={t("history")}
        columns={columns}
        data={data?.data}
        meta={data?.meta}
        params={params}
        isLoading={isLoading}
        isFetching={isFetching}
        error={error}
        onRefresh={refetch}
        emptyTitle={t("historyEmpty")}
      />
    </section>
  );
}

export function ImportStartScreen() {
  return (
    <Allowed>
      <Steps current={0} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <TemplateCard />
        <UploadCard />
      </div>
      <History />
    </Allowed>
  );
}

// --- One import: what the check found, and the import itself ------------------------------

type MessageRow = ImportRow & { id: string };
const ROWS = { filters: { level: filterRules.oneOf(IMPORT_LEVELS) } };

function Messages({ id }: { id: string }) {
  const t = useTranslations("hrm.import");
  const label = useLabel();
  const params = useTableParams(ROWS);
  const { page, limit } = params;
  const { data, isLoading, isFetching, error, refetch } =
    useListImportRowsQuery({
      id,
      query: { page, limit, ...params.filters },
    });
  const rows = useMemo(
    () => data?.data.map((row) => ({ ...row, id: String(row.row) })),
    [data]
  );
  const columns = useMemo(
    (): DataTableColumn<MessageRow>[] => [
      {
        id: "row",
        header: t("columns.row"),
        cell: ({ row: { original } }) => (
          <span className="tabular-nums">{original.row}</span>
        ),
      },
      {
        id: "employee_code",
        header: t("columns.employee_code"),
        cell: ({ row: { original } }) =>
          original.employee_code ? <Code>{original.employee_code}</Code> : "–",
      },
      {
        id: "messages",
        header: t("columns.messages"),
        enableHiding: false,
        cell: ({ row: { original } }) => (
          <ul className="space-y-1.5 whitespace-normal">
            {original.messages.map(({ level, column, message }) => (
              <li
                key={`${column}-${message}`}
                className="flex flex-wrap items-center gap-2"
              >
                <StatusBadge
                  tone={level === "error" ? "destructive" : "warning"}
                >
                  {t(level)}
                </StatusBadge>
                <span>
                  <span className="font-medium">
                    {label(
                      "importColumns",
                      column,
                      column.replace("custom.", "")
                    )}
                  </span>
                  {": "}
                  {message}
                </span>
              </li>
            ))}
          </ul>
        ),
      },
    ],
    [label, t]
  );
  return (
    <DataTable
      label={t("results")}
      columns={columns}
      data={rows}
      meta={data?.meta}
      params={params}
      isLoading={isLoading}
      isFetching={isFetching}
      error={error}
      onRefresh={refetch}
      emptyTitle={t("noMessages")}
      emptyDescription={t("noMessagesHint")}
      toolbar={
        <FilterBar
          hasSearch={false}
          values={params.filters}
          onChange={params.setFilters}
          filters={[
            {
              key: "level",
              label: t("level"),
              options: IMPORT_LEVELS.map((value) => ({
                value,
                label: t(`levels.${value}`),
              })),
            },
          ]}
        />
      }
    />
  );
}

/** What the server says while it imports. */
function useProgress(row: EmployeeImport | undefined) {
  const dispatch = useAppDispatch();
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  useSocketEvent("hrm.import.progress", (next) => {
    if (next.import_id !== row?.id) return;
    setProgress(next);
    if (next.status !== "importing") {
      dispatch(
        baseApi.util.invalidateTags([
          "Import",
          "Employee",
          "Organization",
          "HrmSettings",
          "Lifecycle",
        ])
      );
    }
  });
  return progress;
}

function Outcome({
  row,
  progress,
}: {
  row: EmployeeImport;
  progress: ImportProgress | null;
}) {
  const t = useTranslations("hrm.import");
  const te = useTranslations("errors");
  if (row.status === "importing") {
    const total = progress?.total || row.valid_rows;
    const done = progress?.done ?? 0;
    return (
      <SectionCard title={t("importing")}>
        <div role="status" className="space-y-2">
          <Progress
            value={total ? (done / total) * 100 : 0}
            aria-label={t("importing")}
          />
          <p className="text-sm text-muted-foreground tabular-nums">
            {t("progress", { done, total })}
          </p>
        </div>
      </SectionCard>
    );
  }
  if (row.status === "done") {
    return (
      <Alert variant="success">
        <LuInfo aria-hidden />
        <AlertDescription>
          {t("done", { count: row.valid_rows })}
        </AlertDescription>
      </Alert>
    );
  }
  if (row.status === "failed") {
    return (
      <FormAlert
        message={t("failed", {
          reason: te(errorKey(row.problem ?? "UNKNOWN")),
        })}
      />
    );
  }
  return !row.can_start && row.valid_rows > 0 ? (
    <Alert variant="warning">
      <LuInfo aria-hidden />
      <AlertDescription>
        {t(row.has_file ? "oldCheck" : "fileGone")}
      </AlertDescription>
    </Alert>
  ) : null;
}

function ImportActions({ row }: { row: EmployeeImport }) {
  const t = useTranslations("hrm.import");
  const act = useApiAction();
  const { ask, dialog } = useConfirm();
  const [check, checking] = useCheckImportMutation();
  const [start] = useStartImportMutation();
  const [download, downloading] = useDownloadImportErrorsMutation();
  const isOpen = row.status !== "importing" && row.status !== "done";
  const askToStart = () =>
    ask({
      title: t("startTitle", { count: row.valid_rows }),
      description: t("startHint"),
      confirmLabel: t("start"),
      run: () => act(start(row.id), t("started")),
    });
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {isOpen ? (
        <Button disabled={!row.can_start} onClick={askToStart}>
          {t("start")}
        </Button>
      ) : null}
      {row.error_rows > 0 && row.has_file ? (
        <LoadingButton
          variant="outline"
          isLoading={downloading.isLoading}
          onClick={() => void act(download(row.id), t("downloaded"))}
        >
          <LuDownload aria-hidden />
          {t("downloadErrors")}
        </LoadingButton>
      ) : null}
      {isOpen && row.has_file ? (
        <LoadingButton
          variant="outline"
          isLoading={checking.isLoading}
          onClick={() => void act(check(row.id), t("checked"))}
        >
          <LuRefreshCw aria-hidden />
          {t("checkAgain")}
        </LoadingButton>
      ) : null}
      {row.status === "done" ? (
        <Button asChild>
          <Link href="/app/hrm/employees">{t("toEmployees")}</Link>
        </Button>
      ) : null}
      <Button variant="ghost" asChild>
        <Link href={PAGE}>{t("another")}</Link>
      </Button>
      {dialog}
    </div>
  );
}

function ImportDetails({ id }: { id: string }) {
  const t = useTranslations("hrm.import");
  const [isRunning, setIsRunning] = useState(false);
  const { data, isLoading, error, refetch } = useGetImportQuery(id, {
    pollingInterval: isRunning ? POLL_MS : 0,
  });
  const progress = useProgress(data);
  if (data && (data.status === "importing") !== isRunning) {
    setIsRunning(!isRunning);
  }
  if (isLoading) return <LoadingSkeleton surface="page" />;
  if (!data) {
    return <ErrorState error={error} title={t("notFound")} onRetry={refetch} />;
  }
  const step = { importing: 3, done: 4 }[data.status as string] ?? 2;
  return (
    <>
      <Steps current={step} />
      <p className="flex flex-wrap items-center gap-2.5 text-sm">
        <span className="font-medium wrap-anywhere">{data.file_name}</span>
        <ImportStatusBadge status={data.status} />
      </p>
      <Outcome row={data} progress={progress} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={t("rows")} value={data.total_rows} />
        <StatCard label={t("valid")} value={data.valid_rows} />
        <StatCard label={t("errors")} value={data.error_rows} />
        <StatCard label={t("warnings")} value={data.warning_rows} />
      </div>
      <ImportActions row={data} />
      <Messages id={id} />
    </>
  );
}

export function ImportScreen({ importId }: { importId: string }) {
  return (
    <Allowed>
      <ImportDetails id={importId} />
    </Allowed>
  );
}
