import { notFound } from "next/navigation";

import { ApprovalsScreen } from "@/features/approvals/components/approvals-screen";
import { APPROVAL_TABS } from "@/features/approvals/types/approvals.types";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("approvals");

export default async function Page({
  params,
}: PageProps<"/app/approvals/[tab]">) {
  const { tab } = await params;
  const known = APPROVAL_TABS.find((name) => name === tab);
  if (!known) notFound();
  return <ApprovalsScreen tab={known} />;
}
