import {
  pageMetadata,
  PlaceholderPage,
} from "@/components/layout/placeholder-page";

export const generateMetadata = () => pageMetadata("platformDashboard");

export default function Page() {
  return <PlaceholderPage page="platformDashboard" />;
}
