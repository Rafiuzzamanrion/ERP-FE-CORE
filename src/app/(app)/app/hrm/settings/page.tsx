import type { Route } from "next";
import { redirect } from "next/navigation";

export default function Page() {
  redirect("/app/hrm/settings/employee-code" as Route);
}
