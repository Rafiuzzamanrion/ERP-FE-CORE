import { NotificationsScreen } from "@/features/notifications/components/notifications-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("platformNotifications");

export default function Page() {
  return <NotificationsScreen area="platform" />;
}
