import { AuditScreen } from "@/features/audit/components/audit-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("audit");

export default function Page() {
  return <AuditScreen area="tenant" />;
}
