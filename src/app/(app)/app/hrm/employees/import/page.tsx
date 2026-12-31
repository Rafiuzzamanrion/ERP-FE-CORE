import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/shared/page-header";
import { ImportStartScreen } from "@/features/hrm/components/import-screens";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("importEmployees");

export default async function Page() {
  const t = await getTranslations("pages.importEmployees");
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <ImportStartScreen />
    </>
  );
}
