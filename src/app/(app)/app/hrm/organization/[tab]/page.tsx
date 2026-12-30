import { notFound } from "next/navigation";

import { OrganizationScreen } from "@/features/hrm/components/organization-screen";
import {
  ORG_CHART,
  ORG_KINDS,
  type OrgTab,
} from "@/features/hrm/types/hrm.types";
import { pageMetadata } from "@/lib/page-metadata";

const TABS: OrgTab[] = [...ORG_KINDS, ORG_CHART];

export const generateMetadata = () => pageMetadata("organization");

export default async function Page({
  params,
}: PageProps<"/app/hrm/organization/[tab]">) {
  const { tab } = await params;
  const known = TABS.find((name) => name === tab);
  if (!known) notFound();
  return <OrganizationScreen tab={known} />;
}
