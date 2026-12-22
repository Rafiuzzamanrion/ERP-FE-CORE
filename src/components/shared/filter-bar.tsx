"use client";

import { useTranslations } from "next-intl";
import { LuX } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { SearchInput } from "./search-input";

const ALL = "__all";

export interface FilterDef {
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

interface FilterBarProps {
  filters?: FilterDef[];
  /** The current values, usually from useTableParams. */
  values: Record<string, string>;
  /** Null clears a filter. */
  onChange: (changes: Record<string, string | null>) => void;
  searchLabel?: string;
  className?: string;
}

export function FilterBar({
  filters = [],
  values,
  onChange,
  searchLabel,
  className,
}: FilterBarProps) {
  const t = useTranslations("common");
  const keys = ["search", ...filters.map((filter) => filter.key)];
  const isFiltered = keys.some((key) => values[key]);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <SearchInput
        value={values.search ?? ""}
        onSearch={(search) => onChange({ search: search || null })}
        label={searchLabel}
        className="w-full sm:w-64"
      />
      {filters.map((filter) => (
        <Select
          key={filter.key}
          value={values[filter.key] ?? ALL}
          onValueChange={(value) =>
            onChange({ [filter.key]: value === ALL ? null : value })
          }
        >
          <SelectTrigger aria-label={filter.label}>
            <span className="text-muted-foreground">{filter.label}:</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t("all")}</SelectItem>
            {filter.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
      {isFiltered ? (
        <Button
          variant="ghost"
          onClick={() =>
            onChange(Object.fromEntries(keys.map((key) => [key, null])))
          }
        >
          <LuX aria-hidden />
          {t("clearFilters")}
        </Button>
      ) : null}
    </div>
  );
}
