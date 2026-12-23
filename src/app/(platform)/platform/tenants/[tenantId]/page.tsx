import { TenantDetailScreen } from "@/features/tenants/components/tenant-detail-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("tenant");

export default async function Page({
  params,
}: PageProps<"/platform/tenants/[tenantId]">) {
  const { tenantId } = await params;
  return <TenantDetailScreen tenantId={tenantId} />;
}
