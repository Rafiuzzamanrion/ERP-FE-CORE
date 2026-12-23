import { TenantsScreen } from "@/features/tenants/components/tenants-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("tenants");

export default function Page() {
  return <TenantsScreen />;
}
