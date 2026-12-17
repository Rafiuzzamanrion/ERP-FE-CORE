"use client";

import AppShell from "@/components/layout/AppShell";
import PageHeader from "@/components/shared/PageHeader";
import { popup } from "@/components/shared/popup";
import { Badge } from "@/components/ui";
import { PrimitivesShowcase } from "./PrimitivesShowcase";
import { SharedShowcase } from "./SharedShowcase";

const demoUser = {
  name: "Demo User",
  email: "demo@example.com",
  role: "admin",
};

export function UiShowcase() {
  return (
    <AppShell
      user={demoUser}
      onLogout={() =>
        popup.info("Logout clicked", { description: "Demo only" })
      }
    >
      <PageHeader
        title="UI kit"
        description="Every reusable component. Use the top bar to switch theme and primary colour."
      >
        <Badge variant="warning">Dev only</Badge>
      </PageHeader>
      <div className="space-y-12">
        <SharedShowcase />
        <PrimitivesShowcase />
      </div>
    </AppShell>
  );
}
