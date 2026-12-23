import { describe, expect, it } from "vitest";

import { deviceName } from "../user-agent";

const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";

describe("deviceName", () => {
  it.each([
    [`${WINDOWS} Chrome/143.0.0.0 Safari/537.36`, "Chrome · Windows"],
    [`${WINDOWS} Chrome/143.0 Safari/537.36 Edg/143.0`, "Edge · Windows"],
    [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Version/19.0 Mobile Safari/604.1",
      "Safari · iOS",
    ],
    [
      "Mozilla/5.0 (Linux; Android 16) Chrome/143.0 Mobile Safari/537.36",
      "Chrome · Android",
    ],
    [
      "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Firefox/140.0",
      "Firefox · Linux",
    ],
    ["python-httpx/0.28", null],
    [null, null],
  ])("%s", (userAgent, name) => {
    expect(deviceName(userAgent)).toBe(name);
  });
});
