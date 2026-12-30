import { getTranslations } from "next-intl/server";

import { PageHeader } from "@/components/shared/page-header";
import { NewEmployeeForm } from "@/features/hrm/components/new-employee-form";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("newEmployee");

export default async function Page() {
  const t = await getTranslations("pages.newEmployee");
  return (
    <>
      <PageHeader title={t("title")} />
      <NewEmployeeForm />
    </>
  );
}
