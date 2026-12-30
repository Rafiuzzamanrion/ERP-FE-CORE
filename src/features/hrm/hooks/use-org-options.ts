"use client";

import { useListOrgOptionsQuery } from "../hrm.api";
import type { OrgKind, Ref } from "../types/hrm.types";

/**
 * What can be chosen. `current` stays in the list when it is archived, because the
 * record may keep it.
 */
export function useOrgOptions(kind: OrgKind, current?: Ref | null) {
  const { data = [] } = useListOrgOptionsQuery(kind);
  const options = data.map(({ id, name, code }) => ({
    value: id,
    // Two can have the same name, and then the code tells them apart.
    label: code ? `${name} (${code})` : name,
  }));
  return current && !data.some(({ id }) => id === current.id)
    ? [{ value: current.id, label: current.name }, ...options]
    : options;
}
