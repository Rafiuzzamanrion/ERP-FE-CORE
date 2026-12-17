import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UiShowcase } from "./_components/UiShowcase";

export const metadata: Metadata = { title: "UI kit (dev only)" };

export default function DevUiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <UiShowcase />;
}
