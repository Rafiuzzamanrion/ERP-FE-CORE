import { RolesScreen } from "@/features/rbac/components/roles-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("roles");

export default function Page() {
  return <RolesScreen />;
}
