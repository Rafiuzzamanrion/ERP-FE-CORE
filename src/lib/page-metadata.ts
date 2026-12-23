import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import type messages from "../../messages/en.json";

export type PageKey = keyof typeof messages.pages;

export async function pageMetadata(page: PageKey): Promise<Metadata> {
  const t = await getTranslations("pages");
  return { title: t(`${page}.title`) };
}
