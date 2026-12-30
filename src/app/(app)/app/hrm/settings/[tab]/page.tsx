import { notFound } from "next/navigation";

import { HrmSettingsScreen } from "@/features/hrm/components/hrm-settings-screen";
import { HRM_SETTINGS_TABS } from "@/features/hrm/types/hrm.types";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("hrmSettings");

export default async function Page({
  params,
}: PageProps<"/app/hrm/settings/[tab]">) {
  const { tab } = await params;
  const known = HRM_SETTINGS_TABS.find(({ slug }) => slug === tab);
  if (!known) notFound();
  return <HrmSettingsScreen tab={known.slug} />;
}
