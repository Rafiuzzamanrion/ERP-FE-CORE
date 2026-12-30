"use client";

import { useTranslations } from "next-intl";

import { errorKey, toApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

/** Asks for a whole number. Says itself when that does not work. */
export function useReveal() {
  const te = useTranslations("errors");
  return async (
    request: PromiseLike<{
      data?: { value: string | null };
      error?: unknown;
    }>
  ) => {
    const { data, error } = await request;
    if (error) toast.error(te(errorKey(toApiError(error).code)));
    return data?.value ?? null;
  };
}
