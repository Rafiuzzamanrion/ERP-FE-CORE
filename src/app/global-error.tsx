"use client";

import { NextIntlClientProvider } from "next-intl";

import { ErrorState } from "@/components/shared/error-state";

import messages from "../../messages/en.json";

import "./globals.css";

/** When the root layout itself fails. It replaces the layout, so it brings everything. */
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <NextIntlClientProvider locale="en" messages={messages}>
          <main className="flex min-h-dvh items-center justify-center">
            <ErrorState onRetry={reset} />
          </main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
