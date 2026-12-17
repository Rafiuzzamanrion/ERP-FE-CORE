"use client";

import PageHeader from "@/components/shared/PageHeader";
import { NoDataFound } from "@/components/shared/NoDataFound";

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Overview of your workspace." />
      <NoDataFound
        title="Nothing here yet"
        description="Dashboard content will appear here once the HRM module is added."
      />
    </>
  );
}
