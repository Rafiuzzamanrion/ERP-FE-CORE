"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Route } from "next";
import { useCallback, useMemo } from "react";

export interface TableSort {
  id: string;
  desc: boolean;
}

export const DEFAULT_LIMIT = 20;
const RESERVED = new Set(["page", "limit", "sort"]);

function wholeNumber(value: string | null, fallback: number, max: number) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= max
    ? number
    : fallback;
}

export function readTableParams(params: URLSearchParams) {
  const sort = params.get("sort");
  return {
    page: wholeNumber(params.get("page"), 1, Number.MAX_SAFE_INTEGER),
    // The API refuses more than 100.
    limit: wholeNumber(params.get("limit"), DEFAULT_LIMIT, 100),
    sort: sort ? { id: sort.replace(/^-/, ""), desc: sort[0] === "-" } : null,
    filters: Object.fromEntries(
      [...params].filter(([key, value]) => !RESERVED.has(key) && value)
    ),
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
export function useTableParams() {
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
      ...readTableParams(searchParams),
      setPage: (page: number) => change({ page }),
      setLimit: (limit: number) => change({ limit }),
      setSort: (sort: TableSort | null) =>
        change({ sort: sort && `${sort.desc ? "-" : ""}${sort.id}` }),
      setFilters: change,
    }),
    [change, searchParams]
  );
}
