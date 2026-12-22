import { getRequestConfig } from "next-intl/server";

import messages from "../../messages/en.json";
import { DEFAULT_TIMEZONE } from "@/lib/date";

/** English only for now. Bangla is added as messages/bn.json (ADR-017). */
export default getRequestConfig(async () => ({
  locale: "en",
  messages,
  timeZone: DEFAULT_TIMEZONE,
}));
