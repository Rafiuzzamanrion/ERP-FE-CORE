"use client";

import { createContext, useContext } from "react";

import {
  DEFAULT_TIMEZONE,
  formatDate,
  formatDateTime,
  fromNow,
} from "@/lib/date";
import { cn } from "@/lib/utils";

const ViewerTimezone = createContext(DEFAULT_TIMEZONE);

/** Set from the profile of the person who is signed in. */
export const ViewerTimezoneProvider = ViewerTimezone.Provider;

export const useViewerTimezone = () => useContext(ViewerTimezone);

interface DateTimeProps {
  /** ISO 8601 in UTC, as the API sends it. */
  value: string;
  format?: "datetime" | "date" | "relative";
  className?: string;
}

export function DateTime({
  value,
  format = "datetime",
  className,
}: DateTimeProps) {
  const timezone = useViewerTimezone();
  const full = formatDateTime(value, timezone);
  const text = {
    datetime: () => full,
    date: () => formatDate(value, timezone),
    relative: () => fromNow(value),
  }[format]();
  return (
    <time
      dateTime={value}
      title={full}
      className={cn("whitespace-nowrap tabular-nums", className)}
      // "5 minutes ago" can differ by a minute between the server and the browser.
      suppressHydrationWarning={format === "relative"}
    >
      {text}
    </time>
  );
}
