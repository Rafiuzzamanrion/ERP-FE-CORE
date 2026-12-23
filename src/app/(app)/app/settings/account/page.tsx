import { AccountScreen } from "@/features/auth/components/account-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("account");

export default function Page() {
  return <AccountScreen />;
}
