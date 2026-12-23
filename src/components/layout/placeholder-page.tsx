import { useTranslations } from "next-intl";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";

/** Holds the place of a screen that comes in a later step. */
export function PlaceholderPage({
  page,
}: {
  page: "dashboard" | "platformDashboard";
}) {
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
