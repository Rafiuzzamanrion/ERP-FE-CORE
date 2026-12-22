import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { TenantGate } from "@/components/layout/tenant-gate";
import { AppProviders } from "@/components/providers/app-providers";
import { auth } from "@/lib/auth";

export default async function TenantLayout({ children }: LayoutProps<"/app">) {
  const session = await auth();
  if (!session) redirect("/login");
  return (
    <AppProviders session={session}>
      <AppShell area="tenant">
        <TenantGate>{children}</TenantGate>
      </AppShell>
    </AppProviders>
  );
}
