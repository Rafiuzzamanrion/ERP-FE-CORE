"use client";

import { useTranslations } from "next-intl";
import { LuEllipsis } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface RowAction<TRow> {
  label: string;
  onSelect: (row: TRow) => void;
  isDestructive?: boolean;
  isHidden?: (row: TRow) => boolean;
}

interface RowMenuProps<TRow> {
  row: TRow;
  actions: RowAction<TRow>[];
  /** Says whose menu it is, where no table row does. */
  label?: string;
  className?: string;
}

/** What can be done with one record. Nothing at all when every action is hidden. */
export function RowMenu<TRow>({
  row,
  actions,
  label,
  className,
}: RowMenuProps<TRow>) {
  const t = useTranslations("table");
  const shown = actions.filter((action) => !action.isHidden?.(row));
  if (shown.length === 0) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={label ?? t("rowActions")}
          className={className}
        >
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
