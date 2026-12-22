import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AuthProviders } from "@/components/providers/auth-providers";

import { Showcase } from "./showcase";

export const metadata: Metadata = { title: "UI kit" };

/** The approved visual reference. It does not exist in production. */
export default function DevUiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <AuthProviders>
      <Suspense>
        <Showcase />
      </Suspense>
    </AuthProviders>
  );
}
