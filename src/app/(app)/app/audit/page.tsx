import {
  pageMetadata,
  PlaceholderPage,
} from "@/components/layout/placeholder-page";

export const generateMetadata = () => pageMetadata("audit");

export default function Page() {
  return <PlaceholderPage page="audit" />;
}
