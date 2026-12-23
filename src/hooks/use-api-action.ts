"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";

import { errorKey, toApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

/**
 * Runs a mutation that has no form, and shows how it ended. Resolves to true when it
 * worked. A form shows its errors itself, with applyApiError.
 */
export function useApiAction() {
  const t = useTranslations("errors");
  return useCallback(
    async (request: PromiseLike<{ error?: unknown }>, success: string) => {
      const { error } = await request;
      if (error) toast.error(t(errorKey(toApiError(error).code)));
      else toast.success(success);
      return !error;
    },
    [t]
  );
}
