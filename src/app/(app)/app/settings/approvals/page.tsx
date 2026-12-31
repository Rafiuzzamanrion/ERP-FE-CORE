import { ApprovalSettingsScreen } from "@/features/approvals/components/approval-settings-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("approvalSettings");

export default function Page() {
  return <ApprovalSettingsScreen />;
}
