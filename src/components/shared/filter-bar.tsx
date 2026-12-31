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
import { formatCalendarDate } from "@/lib/date";
import { cn } from "@/lib/utils";

import { DatePicker } from "./date-picker";
import { SearchInput } from "./search-input";

const ALL = "__all";

/** The label replaces the text of the button, so it has to say the date too. */
const dateLabel = (label: string, value: string | undefined) =>
  value ? `${label}: ${formatCalendarDate(value)}` : label;

export interface FilterDef {
  key: string;
  label: string;
  /** Without options it is a date. */
  options?: { value: string; label: string }[];
  /** What it means to choose nothing, when that is not everything. */
  allLabel?: string;
  /** One of the options is always chosen, so there is no "All". */
  isRequired?: boolean;
}

interface FilterBarProps {
  filters?: FilterDef[];
  /** The current values, usually from useTableParams. */
  values: Record<string, string | undefined>;
  /** Null clears a filter. */
  onChange: (changes: Record<string, string | null>) => void;
  searchLabel?: string;
  /** Off for a list that the API cannot search. */
  hasSearch?: boolean;
  className?: string;
}

export function FilterBar({
  filters = [],
  values,
  onChange,
  searchLabel,
  hasSearch = true,
  className,
}: FilterBarProps) {
  const t = useTranslations("common");
  const keys = ["search", ...filters.map((filter) => filter.key)];
  const isFiltered =
    Boolean(values.search) ||
    filters.some(({ key, isRequired }) => !isRequired && values[key]);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {hasSearch ? (
        <SearchInput
          value={values.search ?? ""}
          onSearch={(search) => onChange({ search: search || null })}
          label={searchLabel}
          className="w-full sm:w-64"
        />
      ) : null}
      {filters.map((filter) =>
        filter.options ? (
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
              {filter.isRequired ? null : (
                <SelectItem value={ALL}>
                  {filter.allLabel ?? t("all")}
                </SelectItem>
              )}
              {filter.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <DatePicker
            key={filter.key}
            aria-label={dateLabel(filter.label, values[filter.key])}
            placeholder={filter.label}
            value={values[filter.key] ?? ""}
            onChange={(value) => onChange({ [filter.key]: value || null })}
          />
        )
      )}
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
