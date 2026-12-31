import { ApprovalsScreen } from "@/features/approvals/components/approvals-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("approvals");

export default function Page() {
  return <ApprovalsScreen />;
}
