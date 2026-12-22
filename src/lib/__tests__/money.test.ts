import { describe, expect, it } from "vitest";

import { formatMoney, toPoisha } from "../money";

describe("formatMoney", () => {
  it("shows poisha as taka with two decimals", () => {
    expect(formatMoney(123450)).toBe("৳1,234.50");
  });

  it("groups lakh and crore the Bangladeshi way", () => {
    expect(formatMoney(1234567800)).toBe("৳1,23,45,678.00");
  });

  it("keeps the sign of a negative amount", () => {
    expect(formatMoney(-50)).toBe("-৳0.50");
  });

  it("refuses an amount that is not whole poisha", () => {
    expect(() => formatMoney(10.5)).toThrow(RangeError);
  });
});

describe("toPoisha", () => {
  it.each([
    ["1234.5", 123450],
    ["0.29", 29],
    ["1,234.50", 123450],
    ["10", 1000],
  ])("reads %s", (text, poisha) => {
    expect(toPoisha(text)).toBe(poisha);
  });

  it.each(["", "abc", "1.234", "-5"])("refuses %j", (text) => {
    expect(toPoisha(text)).toBeNull();
  });
});
