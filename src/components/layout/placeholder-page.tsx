import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

import type messages from "../../../messages/en.json";

export type PageKey = keyof typeof messages.pages;

export async function pageMetadata(page: PageKey): Promise<Metadata> {
  const t = await getTranslations("pages");
  return { title: t(`${page}.title`) };
}

/** Holds the place of a screen that comes in a later step. */
export function PlaceholderPage({ page }: { page: PageKey }) {
  const t = useTranslations("pages");
  return (
    <>
      <PageHeader
        title={t(`${page}.title`)}
        description={t(`${page}.description`)}
      />
      <EmptyState
        title={t(`${page}.emptyTitle`)}
        description={t(`${page}.emptyDescription`)}
      />
    </>
  );
}
