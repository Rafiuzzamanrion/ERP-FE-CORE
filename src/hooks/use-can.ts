"use client";

import { useCallback } from "react";

import { useSession } from "@/components/providers/session-provider";

/** Whether to show an action. The backend decides whether it is really allowed. */
export function useCan() {
  const { permissions, platformPermissions } = useSession();
  return useCallback(
    (permission: string) =>
      permission.startsWith("platform.")
        ? platformPermissions.includes(permission)
        : permission in permissions,
    [permissions, platformPermissions]
  );
}
