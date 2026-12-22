import {
  pageMetadata,
  PlaceholderPage,
} from "@/components/layout/placeholder-page";

export const generateMetadata = () => pageMetadata("users");

export default function Page() {
  return <PlaceholderPage page="users" />;
}
