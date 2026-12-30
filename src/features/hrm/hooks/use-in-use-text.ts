"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";

import type { KnownError } from "@/lib/error-messages";

const USERS_OF = [
  "employees",
  "branches",
  "departments",
  "designations",
] as const;

/** Says what still uses a record, and how many times, when the API answers IN_USE. */
export function useInUseText() {
  const t = useTranslations("hrm.org");
  return useCallback(
    (name: string) =>
      ({ code, errors }: KnownError) => {
        if (code !== "IN_USE") return null;
        const usage = USERS_OF.flatMap((user) => {
          const count = Number(errors.find((e) => e.field === user)?.message);
          return count > 0 ? [t(`usage.${user}`, { count })] : [];
        });
        return usage.length > 0
          ? t("inUse", { name, usage: usage.join(", ") })
          : null;
      },
    [t]
  );
}
