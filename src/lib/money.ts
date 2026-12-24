const formatters = new Map<string, Intl.NumberFormat>();

function formatter(currency: string, digits: 0 | 2) {
  const key = `${currency}${digits}`;
  let found = formatters.get(key);
  if (!found) {
    // en-IN groups digits as lakh and crore, which is also how Bangladesh does it.
    found = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    formatters.set(key, found);
  }
  return found;
}

/** Money is whole poisha everywhere. It becomes taka only here, for display. */
export function formatMoney(
  poisha: number,
  currency = "BDT",
  digits: 0 | 2 = 2
): string {
  if (!Number.isSafeInteger(poisha)) {
    throw new RangeError("Money must be whole poisha");
  }
  return formatter(currency, digits).format(poisha / 100);
}

/** Reads what somebody typed, without floating point. Null when it is not money. */
export function toPoisha(text: string): number | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(text.trim().replaceAll(",", ""));
  if (!match) return null;
  const poisha =
    Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(poisha) ? poisha : null;
}
