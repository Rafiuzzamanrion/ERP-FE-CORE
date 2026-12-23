import { UsersScreen } from "@/features/users/components/users-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("users");

export default function Page() {
  return <UsersScreen />;
}
