import { PlaceholderPage } from "@/components/layout/placeholder-page";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("dashboard");

export default function Page() {
  return <PlaceholderPage page="dashboard" />;
}
