import { EmployeesScreen } from "@/features/hrm/components/employees-screen";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("employees");

export default function Page() {
  return <EmployeesScreen />;
}
