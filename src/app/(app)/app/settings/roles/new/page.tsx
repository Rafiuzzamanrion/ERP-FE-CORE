import { RoleEditor } from "@/features/rbac/components/role-editor";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("newRole");

export default async function Page({
  searchParams,
}: PageProps<"/app/settings/roles/new">) {
  const { from } = await searchParams;
  return <RoleEditor copyOf={typeof from === "string" ? from : undefined} />;
}
