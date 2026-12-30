import type { Route } from "next";
import { redirect } from "next/navigation";

export default async function Page({
  params,
}: PageProps<"/app/hrm/employees/[employeeId]">) {
  const { employeeId } = await params;
  redirect(`/app/hrm/employees/${employeeId}/overview` as Route);
}
