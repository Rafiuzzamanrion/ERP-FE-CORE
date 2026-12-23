import { describe, expect, it } from "vitest";

import {
  calendarDateOf,
  formatDate,
  formatDateTime,
  fromApiDate,
  startOfDay,
  timezones,
  toApiDate,
  zoneName,
} from "../date";

const MOMENT = "2026-12-22T20:30:00Z";

describe("dates", () => {
  it("shows a UTC moment in the viewer's time zone, with the zone's name", () => {
    expect(formatDateTime(MOMENT, "Asia/Dhaka")).toBe(
      "23 Dec 2026, 02:30 (GMT+6)"
    );
    expect(formatDateTime(MOMENT, "UTC")).toBe("22 Dec 2026, 20:30 (UTC)");
  });

  it("uses the day it is for the viewer", () => {
    expect(formatDate(MOMENT, "Asia/Dhaka")).toBe("23 Dec 2026");
    expect(formatDate(MOMENT, "America/New_York")).toBe("22 Dec 2026");
  });

  it("names the zone at that moment, so summer time is right", () => {
    expect(zoneName("2026-07-01T12:00:00Z", "Europe/London")).toBe("GMT+1");
    expect(zoneName("2026-01-01T12:00:00Z", "Europe/London")).toBe("GMT");
  });

  it("keeps a calendar date the same through the API format", () => {
    expect(toApiDate(fromApiDate("2026-02-28"))).toBe("2026-02-28");
  });

  it("begins a day at the viewer's own midnight", () => {
    expect(startOfDay("2026-12-23", "Asia/Dhaka")).toBe(
      "2026-12-22T18:00:00.000Z"
    );
    expect(startOfDay("2026-12-31", "Asia/Dhaka", 1)).toBe(
      "2026-12-31T18:00:00.000Z"
    );
    // The clock changes on this day, so it has 23 hours.
    expect(startOfDay("2026-03-29", "Europe/London", 1)).toBe(
      "2026-03-29T23:00:00.000Z"
    );
    expect(calendarDateOf(MOMENT, "Asia/Dhaka")).toBe("2026-12-23");
  });

  it("offers every time zone, the default one included", () => {
    expect(timezones()).toContainEqual({
      value: "Asia/Dhaka",
      label: "Asia/Dhaka",
    });
  });
});
