import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { RowMenu, type RowAction } from "./row-menu";
import { TableFrame, TableScroll } from "./table-frame";

interface SimpleTableProps<TRow extends { id: string }> {
  /** Names the table for screen readers. */
  label: string;
  heads: string[];
  rows: TRow[];
  /** One cell for each head. */
  cells: (row: TRow) => ReactNode[];
  actions?: RowAction<TRow>[];
  /** Says whose menu it is. */
  menuLabel?: (row: TRow) => string;
  className?: string;
}

/** A short list that needs no pages, sorting or filters. Those are for DataTable. */
export function SimpleTable<TRow extends { id: string }>({
  label,
  heads,
  rows,
  cells,
  actions,
  menuLabel,
  className,
}: SimpleTableProps<TRow>) {
  const t = useTranslations("table");
  return (
    <TableFrame className={className}>
      <TableScroll label={label}>
        <Table aria-label={label}>
          <TableHeader>
            <TableRow>
              {heads.map((head) => (
                <TableHead key={head}>{head}</TableHead>
              ))}
              {actions ? (
                <TableHead>
                  <span className="sr-only">{t("rowActions")}</span>
                </TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                {cells(row).map((cell, index) => (
                  <TableCell key={heads[index]}>{cell}</TableCell>
                ))}
                {actions ? (
                  <TableCell className="text-right">
                    <RowMenu
                      row={row}
                      actions={actions}
                      label={menuLabel?.(row)}
                    />
                  </TableCell>
                ) : null}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableScroll>
    </TableFrame>
  );
}
