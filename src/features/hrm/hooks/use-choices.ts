"use client";

import { useTranslations } from "next-intl";

import type messages from "../../../../messages/en.json";

type Group =
  "types" | "status_values" | "genders" | "maritals" | "festivals" | "states";

/** Options for a select, from the codes of the API and their texts. */
export function useChoices() {
  const t = useTranslations("hrm");
  return <G extends Group>(
    group: G,
    codes: readonly (keyof (typeof messages.hrm)[G] & string)[]
  ) =>
    codes.map((value) => ({
      value: value as string,
      label: t(`${group}.${value}` as Parameters<typeof t>[0]),
    }));
}
