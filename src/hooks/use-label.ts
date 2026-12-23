"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";

import type messages from "../../messages/en.json";

/**
 * The text for a code from the backend, such as an audit action. A new module may send
 * codes that have no text yet: those show the fallback, or the code itself.
 */
export function useLabel() {
  const t = useTranslations("labels");
  return useCallback(
    (group: keyof typeof messages.labels, code: string, fallback = code) => {
      // A dot would mean a deeper level of the messages.
      const key = `${group}.${code.replaceAll(".", "_")}` as Parameters<
        typeof t
      >[0];
      return t.has(key) ? t(key) : fallback;
    },
    [t]
  );
}
