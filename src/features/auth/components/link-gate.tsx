"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { LuUnlink } from "react-icons/lu";

import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

import { useLinkToken } from "../hooks/use-link-token";

interface LinkGateProps {
  /** Shown when the link has no token. */
  action: ReactNode;
  children: (token: string) => ReactNode;
}

export function LinkGate({ action, children }: LinkGateProps) {
  const t = useTranslations("auth");
  const token = useLinkToken();
  if (token === undefined) return <LoadingSkeleton variant="form" count={2} />;
  if (!token) {
    return (
      <EmptyState
        icon={LuUnlink}
        title={t("badLinkTitle")}
        description={t("badLinkDescription")}
        action={action}
      />
    );
  }
  return children(token);
}
