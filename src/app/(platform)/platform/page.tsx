import { PlaceholderPage } from "@/components/layout/placeholder-page";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("platformDashboard");

export default function Page() {
  return <PlaceholderPage page="platformDashboard" />;
}
