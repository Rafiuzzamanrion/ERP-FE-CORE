import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AuthProviders } from "@/components/providers/auth-providers";

import { ReferenceScreen } from "./reference-screen";

export const metadata: Metadata = { title: "Reference screen" };

/** docs/design/aurora-reference.html, built from our components. Not in production. */
export default function ReferencePage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <AuthProviders>
      <Suspense>
        <ReferenceScreen />
      </Suspense>
    </AuthProviders>
  );
}
