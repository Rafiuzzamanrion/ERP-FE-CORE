"use client";

import {
  columnVisibilityFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo, useState, type ReactNode } from "react";
import {
  LuArrowDown,
  LuArrowUp,
  LuChevronsUpDown,
  LuColumns3,
  LuEllipsis,
  LuRefreshCw,
  LuSearchX,
} from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { PageMeta } from "@/types/api";

import { EmptyState } from "../empty-state";
import { ErrorState } from "../error-state";
import { IconButton } from "../icon-button";
import { Pagination } from "../pagination";
import { TableFrame, TableScroll } from "../table-frame";
import type { useTableParams } from "./use-table-params";

const features = tableFeatures({
  columnVisibilityFeature,
  rowSelectionFeature,
  rowSortingFeature,
  /** "end" is for money, other numbers and the row menu. */
  columnMeta: {} as { align?: "end" },
});

/** Sorting is off unless a column sets `enableSorting: true`: the API must support it. */
export type DataTableColumn<TRow extends RowData> = ColumnDef<
  typeof features,
  TRow
>;

export interface RowAction<TRow> {
  label: string;
  onSelect: (row: TRow) => void;
  isDestructive?: boolean;
  isHidden?: (row: TRow) => boolean;
}

interface DataTableProps<TRow extends RowData & { id: string }> {
  /** Names the table for screen readers. */
  label: string;
  /** Keep this outside the component or in useMemo. */
  columns: DataTableColumn<TRow>[];
  data: TRow[] | undefined;
  meta: PageMeta | undefined;
  params: ReturnType<typeof useTableParams>;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  onRefresh?: () => void;
  /** Usually a FilterBar. */
  toolbar?: ReactNode;
  /** Drawn inside the box, above the columns. */
  heading?: ReactNode;
  rowActions?: RowAction<TRow>[];
  /** Turns on the checkboxes. Shown while rows are selected. */
  bulkActions?: (rows: TRow[]) => ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
}

const ACTIONS = "_actions";
const NO_ROWS: never[] = [];

const alignOf = (column: { columnDef: { meta?: { align?: "end" } } }) =>
  column.columnDef.meta?.align === "end" ? "text-end" : undefined;
const SKELETON_ROWS = [0, 1, 2, 3, 4];

/**
 * Not a `cell` of the columns: screens make new actions at every render, which
 * would make a new cell and close the open menu.
 */
function RowMenu<TRow>({
  row,
  actions,
}: {
  row: TRow;
  actions: RowAction<TRow>[];
}) {
  const t = useTranslations("table");
  const shown = actions.filter((action) => !action.isHidden?.(row));
  if (shown.length === 0) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={t("rowActions")}>
          <LuEllipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {shown.map((action) => (
          <DropdownMenuItem
            key={action.label}
            variant={action.isDestructive ? "destructive" : "default"}
            onSelect={() => action.onSelect(row)}
          >
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The server does the paging, sorting and filtering. The address holds the choices. */
export function DataTable<TRow extends RowData & { id: string }>({
  label,
  columns: ownColumns,
  data = NO_ROWS,
  meta,
  params,
  isLoading = false,
  isFetching = false,
  isError = false,
  onRefresh,
  toolbar,
  heading,
  rowActions,
  bulkActions,
  emptyTitle,
  emptyDescription,
  className,
}: DataTableProps<TRow>) {
  const t = useTranslations("table");
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [columnVisibility, setColumnVisibility] = useState({});
  const isSelectable = Boolean(bulkActions);
  const hasActions = Boolean(rowActions?.length);

  const columns = useMemo(() => {
    const select: DataTableColumn<TRow> = {
      id: "_select",
      enableSorting: false,
      enableHiding: false,
      header: ({ table }) => (
        <Checkbox
          aria-label={t("selectAll")}
          checked={
            table.getIsAllRowsSelected() ||
            (table.getIsSomeRowsSelected() && "indeterminate")
          }
          onCheckedChange={(checked) =>
            table.toggleAllRowsSelected(checked === true)
          }
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label={t("selectRow")}
          checked={row.getIsSelected()}
          onCheckedChange={(checked) => row.toggleSelected(checked === true)}
        />
      ),
    };
    const actions: DataTableColumn<TRow> = {
      id: ACTIONS,
      meta: { align: "end" },
      enableSorting: false,
      enableHiding: false,
      header: () => <span className="sr-only">{t("rowActions")}</span>,
    };
    return [
      ...(isSelectable ? [select] : []),
      ...ownColumns,
      ...(hasActions ? [actions] : []),
    ];
  }, [hasActions, isSelectable, ownColumns, t]);

  const sorting = useMemo<SortingState>(
    () => (params.sort ? [params.sort] : []),
    [params.sort]
  );

  const table = useTable({
    features,
    columns,
    data,
    defaultColumn: { enableSorting: false },
    getRowId: (row) => row.id,
    manualSorting: true,
    state: { rowSelection, columnVisibility, sorting },
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    onSortingChange: (change) => {
      const next = typeof change === "function" ? change(sorting) : change;
      params.setSort(next[0] ?? null);
    },
  });

  const selected = data.filter((row) => rowSelection[row.id]);
  const hideable = table.getAllLeafColumns().filter((c) => c.getCanHide());
  const width = table.getVisibleLeafColumns().length;
  const isFiltered = Object.keys(params.filters).length > 0;
  const hasTools = Boolean(toolbar || onRefresh || hideable.length > 1);
  const nameOf = (column: { id: string; columnDef: { header?: unknown } }) =>
    typeof column.columnDef.header === "string"
      ? column.columnDef.header
      : column.id;

  const body = () => {
    if (isLoading) {
      return SKELETON_ROWS.map((row) => (
        <TableRow key={row} className="h-13">
          {table.getVisibleLeafColumns().map((column) => (
            <TableCell key={column.id}>
              <Skeleton className="h-5 w-full max-w-40" />
            </TableCell>
          ))}
        </TableRow>
      ));
    }
    if (isError || data.length === 0) {
      return (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={width} className="whitespace-normal">
            {isError ? (
              <ErrorState className="border-none" onRetry={onRefresh} />
            ) : (
              <EmptyState
                className="border-none"
                icon={isFiltered ? LuSearchX : undefined}
                title={
                  isFiltered
                    ? t("emptySearchTitle")
                    : (emptyTitle ?? t("emptyTitle"))
                }
                description={
                  isFiltered ? t("emptySearchDescription") : emptyDescription
                }
              />
            )}
          </TableCell>
        </TableRow>
      );
    }
    return table.getRowModel().rows.map((row) => (
      <TableRow
        key={row.id}
        className="h-13"
        data-state={row.getIsSelected() ? "selected" : undefined}
      >
        {row.getVisibleCells().map((cell) => (
          <TableCell key={cell.id} className={alignOf(cell.column)}>
            {rowActions && cell.column.id === ACTIONS ? (
              <RowMenu row={row.original} actions={rowActions} />
            ) : (
              <table.FlexRender cell={cell} />
            )}
          </TableCell>
        ))}
      </TableRow>
    ));
  };

  return (
    <div className={cn("space-y-3", className)}>
      {hasTools ? (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="min-w-0 flex-1 max-sm:basis-full">{toolbar}</div>
          {onRefresh ? (
            <IconButton
              label={t("refresh")}
              variant="outline"
              disabled={isFetching}
              onClick={onRefresh}
            >
              <LuRefreshCw className={cn(isFetching && "animate-spin")} />
            </IconButton>
          ) : null}
          {hideable.length > 1 ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <LuColumns3 aria-hidden />
                  {t("columns")}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {hideable.map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={column.getIsVisible()}
                    onCheckedChange={(checked) =>
                      column.toggleVisibility(checked === true)
                    }
                    onSelect={(event) => event.preventDefault()}
                  >
                    {nameOf(column)}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      ) : null}

      {bulkActions && selected.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-md bg-accent px-4 py-2 text-sm text-accent-foreground">
          <span role="status">{t("selected", { count: selected.length })}</span>
          {bulkActions(selected)}
        </div>
      ) : null}

      <TableFrame
        className={cn(
          "transition-opacity",
          isFetching && !isLoading && "opacity-60"
        )}
      >
        {heading}
        <TableScroll label={label}>
          <Table aria-label={label} aria-busy={isLoading || isFetching}>
            <TableHeader>
              {table.getHeaderGroups().map((group) => (
                <TableRow key={group.id}>
                  {group.headers.map((header) => {
                    const { column } = header;
                    const sorted = column.getIsSorted();
                    const Icon =
                      sorted === "asc"
                        ? LuArrowUp
                        : sorted === "desc"
                          ? LuArrowDown
                          : LuChevronsUpDown;
                    if (!column.getCanSort()) {
                      return (
                        <TableHead key={header.id} className={alignOf(column)}>
                          <table.FlexRender header={header} />
                        </TableHead>
                      );
                    }
                    return (
                      <TableHead
                        key={header.id}
                        className={alignOf(column)}
                        aria-sort={
                          sorted === "asc"
                            ? "ascending"
                            : sorted === "desc"
                              ? "descending"
                              : "none"
                        }
                      >
                        <Button
                          variant="ghost"
                          size="sm"
                          className={cn(
                            "-ms-2.5 text-xs text-muted-foreground",
                            alignOf(column) && "ms-0 -me-2.5"
                          )}
                          aria-label={t("sortBy", { column: nameOf(column) })}
                          onClick={() => column.toggleSorting(sorted === "asc")}
                        >
                          <table.FlexRender header={header} />
                          <Icon aria-hidden />
                        </Button>
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>{body()}</TableBody>
          </Table>
        </TableScroll>
      </TableFrame>

      {meta && !isError ? (
        <Pagination
          meta={meta}
          onPageChange={params.setPage}
          onLimitChange={params.setLimit}
        />
      ) : null}
    </div>
  );
}
