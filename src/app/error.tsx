"use client";

import { ErrorState } from "@/components/shared/error-state";

export default function PageError({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center">
      <ErrorState onRetry={reset} />
    </main>
  );
}
