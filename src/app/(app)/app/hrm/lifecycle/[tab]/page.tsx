import { notFound } from "next/navigation";

import { LifecycleScreen } from "@/features/hrm/components/lifecycle-screen";
import { LIFECYCLE_TABS } from "@/features/hrm/types/hrm.types";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("lifecycle");

export default async function Page({
  params,
}: PageProps<"/app/hrm/lifecycle/[tab]">) {
  const { tab } = await params;
  const known = LIFECYCLE_TABS.find((name) => name === tab);
  if (!known) notFound();
  return <LifecycleScreen tab={known} />;
}
