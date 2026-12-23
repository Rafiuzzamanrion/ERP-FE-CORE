import { StaffScreen } from "@/features/rbac/components/staff-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("staff");

export default function Page() {
  return <StaffScreen />;
}
