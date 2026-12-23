import { CompanyScreen } from "@/features/tenants/components/company-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("company");

export default function Page() {
  return <CompanyScreen />;
}
