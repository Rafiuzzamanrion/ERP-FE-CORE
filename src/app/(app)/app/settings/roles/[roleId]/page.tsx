import { RoleEditor } from "@/features/rbac/components/role-editor";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("role");

export default async function Page({
  params,
}: PageProps<"/app/settings/roles/[roleId]">) {
  const { roleId } = await params;
  return <RoleEditor roleId={roleId} />;
}
