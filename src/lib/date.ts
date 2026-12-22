import dayjs from "./dayjs";

export const DEFAULT_TIMEZONE = "Asia/Dhaka";

const DATE = "DD MMM YYYY";
const API_DATE = "YYYY-MM-DD";

/** The zone's name at that moment, such as "GMT+6". */
export function zoneName(iso: string, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    timeZoneName: "shortOffset",
  }).formatToParts(new Date(iso));
  const name = parts.find((part) => part.type === "timeZoneName")?.value;
  if (timezone === "UTC") return "UTC";
  // Some versions of ICU write plain GMT as "GMT+0".
  return name === "GMT+0" ? "GMT" : (name ?? timezone);
}

export function formatDate(iso: string, timezone = DEFAULT_TIMEZONE): string {
  return dayjs.utc(iso).tz(timezone).format(DATE);
}

export function formatDateTime(
  iso: string,
  timezone = DEFAULT_TIMEZONE
): string {
  const local = dayjs.utc(iso).tz(timezone).format(`${DATE}, HH:mm`);
  return `${local} (${zoneName(iso, timezone)})`;
}

export function fromNow(iso: string): string {
  return dayjs.utc(iso).fromNow();
}

/** A calendar date has no time zone, so these two never go through UTC. */
export function toApiDate(date: Date): string {
  return dayjs(date).format(API_DATE);
}

export function fromApiDate(value: string): Date {
  return dayjs(value, API_DATE, true).toDate();
}

export function formatCalendarDate(value: string): string {
  return dayjs(value, API_DATE, true).format(DATE);
}
