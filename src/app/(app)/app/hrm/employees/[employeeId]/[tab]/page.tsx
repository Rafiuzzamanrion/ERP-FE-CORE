import { notFound } from "next/navigation";

import { EmployeeTab } from "@/features/hrm/components/employee-tabs";
import { EMPLOYEE_TABS } from "@/features/hrm/types/hrm.types";

export default async function Page({
  params,
}: PageProps<"/app/hrm/employees/[employeeId]/[tab]">) {
  const { employeeId, tab } = await params;
  const known = EMPLOYEE_TABS.find((name) => name === tab);
  if (!known) notFound();
  return <EmployeeTab employeeId={employeeId} tab={known} />;
}
