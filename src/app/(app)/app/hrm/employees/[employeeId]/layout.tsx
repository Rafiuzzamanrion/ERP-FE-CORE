import { EmployeeLayout } from "@/features/hrm/components/employee-layout";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = () => pageMetadata("employee");

export default async function Layout({
  children,
  params,
}: LayoutProps<"/app/hrm/employees/[employeeId]">) {
  const { employeeId } = await params;
  return <EmployeeLayout employeeId={employeeId}>{children}</EmployeeLayout>;
}
