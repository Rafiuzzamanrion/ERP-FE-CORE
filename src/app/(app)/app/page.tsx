import {
  pageMetadata,
  PlaceholderPage,
} from "@/components/layout/placeholder-page";

export const generateMetadata = () => pageMetadata("dashboard");

export default function Page() {
  return <PlaceholderPage page="dashboard" />;
}
