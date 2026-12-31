import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/shared/page-header";
import { ImportScreen } from "@/features/hrm/components/import-screens";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("importEmployees");

export default async function Page({
  params,
}: PageProps<"/app/hrm/employees/import/[importId]">) {
  const { importId } = await params;
  const t = await getTranslations("pages.importEmployees");
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <ImportScreen importId={importId} />
    </>
  );
}
