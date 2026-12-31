"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Route } from "next";
import { useCallback, useMemo } from "react";
import { z } from "zod";

export interface TableSort {
  id: string;
  desc: boolean;
}

export const DEFAULT_LIMIT = 20;
/** More would be too large a number for the database. */
const MAX_PAGE = 1_000_000;

/** The usual kinds of filters, with the limits of the API. */
export const filterRules = {
  search: z.string().transform((text) => text.slice(0, 120)),
  id: z.guid(),
  /** A day, such as 2026-12-30. */
  date: z.iso.date(),
  code: z.string().max(80),
  oneOf: <const T extends readonly string[]>(values: T) => z.enum(values),
};

type FilterShape = Record<string, z.ZodType<string>>;

/** What a list understands in its address. Everything else there is ignored, so that
 * an old or mistyped link never reaches the API. Keep it outside the component. */
export interface KnownParams<TFilters extends FilterShape = FilterShape> {
  filters?: TFilters;
  sorts?: readonly string[];
}

type FilterValues<TFilters extends FilterShape> = {
  [Key in keyof TFilters]?: z.output<TFilters[Key]>;
};

function wholeNumber(value: string | null, fallback: number, max: number) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= max
    ? number
    : fallback;
}

function readSort(value: string | null, sorts: readonly string[]) {
  const id = value?.replace(/^-/, "");
  return id && sorts.includes(id)
    ? { id, desc: value?.startsWith("-") === true }
    : null;
}

export function readTableParams<
  TFilters extends FilterShape = Record<never, never>,
>(
  params: URLSearchParams,
  { filters, sorts = [] }: KnownParams<TFilters> = {}
) {
  const values: Record<string, string> = {};
  for (const [key, rule] of Object.entries(filters ?? {})) {
    const result = rule.safeParse(params.get(key) || undefined);
    if (result.success) values[key] = result.data;
  }
  return {
    page: wholeNumber(params.get("page"), 1, MAX_PAGE),
    // The API refuses more than 100.
    limit: wholeNumber(params.get("limit"), DEFAULT_LIMIT, 100),
    sort: readSort(params.get("sort"), sorts),
    filters: values as FilterValues<TFilters>,
  };
}

/** What every list endpoint takes. Each screen adds the filters that it knows. */
export function toListQuery({
  page,
  limit,
  sort,
}: Pick<ReturnType<typeof readTableParams>, "page" | "limit" | "sort">) {
  return {
    page,
    limit,
    sort: sort ? `${sort.desc ? "-" : ""}${sort.id}` : undefined,
  };
}

type Changes = Record<string, string | number | null>;

/** Any change except of the page itself goes back to the first page. */
export function changeTableParams(params: URLSearchParams, changes: Changes) {
  const next = new URLSearchParams(params);
  if (!("page" in changes)) next.delete("page");
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === "") next.delete(key);
    else next.set(key, String(value));
  }
  if (next.get("page") === "1") next.delete("page");
  return next;
}

/** The page, sorting and filters of a table. They live in the address, so that links,
 * reloading and the back button keep them. */
export function useTableParams<
  TFilters extends FilterShape = Record<never, never>,
>(known?: KnownParams<TFilters>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const change = useCallback(
    (changes: Changes) => {
      const query = changeTableParams(searchParams, changes).toString();
      const href = query ? `${pathname}?${query}` : pathname;
      router.replace(href as Route, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  return useMemo(
    () => ({
      ...readTableParams(searchParams, known),
      setPage: (page: number) => change({ page }),
      setLimit: (limit: number) => change({ limit }),
      setSort: (sort: TableSort | null) =>
        change({ sort: sort && `${sort.desc ? "-" : ""}${sort.id}` }),
      setFilters: change,
      clear: () => router.replace(pathname as Route, { scroll: false }),
    }),
    [change, known, pathname, router, searchParams]
  );
}
