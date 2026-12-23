import { PlansScreen } from "@/features/tenants/components/plans-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("plans");

export default function Page() {
  return <PlansScreen />;
}
