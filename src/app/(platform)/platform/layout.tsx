import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { AppProviders } from "@/components/providers/app-providers";
import { auth } from "@/lib/auth";

export default async function PlatformLayout({
  children,
}: LayoutProps<"/platform">) {
  const session = await auth();
  if (!session) redirect("/login");
  return (
    <AppProviders session={session}>
      <AppShell area="platform">{children}</AppShell>
    </AppProviders>
  );
}
