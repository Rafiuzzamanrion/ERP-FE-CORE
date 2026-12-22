import { parsePhoneNumberFromString } from "libphonenumber-js";

export const DEFAULT_COUNTRY = "BD";
export const DIAL_CODE = "+880";

/** The number as the API stores it, such as "+8801712345678". Null when not valid. */
export function toE164(text: string): string | null {
  const number = parsePhoneNumberFromString(text, DEFAULT_COUNTRY);
  return number?.isValid() ? number.number : null;
}
