import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { AcceptInviteForm } from "@/features/auth/components/accept-invite-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.invite");
  return { title: t("title") };
}

export default function Page() {
  return <AcceptInviteForm />;
}
