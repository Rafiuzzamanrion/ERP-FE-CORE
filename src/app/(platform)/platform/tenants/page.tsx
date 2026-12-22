import {
  pageMetadata,
  PlaceholderPage,
} from "@/components/layout/placeholder-page";

export const generateMetadata = () => pageMetadata("tenants");

export default function Page() {
  return <PlaceholderPage page="tenants" />;
}
