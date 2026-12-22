"use client";

import { ErrorState } from "@/components/shared/error-state";

/** Keeps the menu on the screen when one page fails. */
export default function PageError({ reset }: { reset: () => void }) {
  return <ErrorState onRetry={reset} />;
}
