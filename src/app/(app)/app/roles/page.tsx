import {
  pageMetadata,
  PlaceholderPage,
} from "@/components/layout/placeholder-page";

export const generateMetadata = () => pageMetadata("roles");

export default function Page() {
  return <PlaceholderPage page="roles" />;
}
