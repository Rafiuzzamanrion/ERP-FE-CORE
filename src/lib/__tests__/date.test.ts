import { describe, expect, it } from "vitest";

import {
  formatDate,
  formatDateTime,
  fromApiDate,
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
});
