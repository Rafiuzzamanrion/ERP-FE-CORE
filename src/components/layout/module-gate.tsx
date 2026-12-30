"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { LuLayers } from "react-icons/lu";

import { useSession } from "@/components/providers/session-provider";
import { EmptyState } from "@/components/shared/empty-state";
import { useLabel } from "@/hooks/use-label";
import type { ModuleCode } from "@/types/roles";

interface ModuleGateProps {
  module: ModuleCode;
  children: ReactNode;
}

/** Explains why the pages of a module are closed. The API refuses them as well. */
export function ModuleGate({ module, children }: ModuleGateProps) {
  const t = useTranslations("shell");
  const label = useLabel();
  if (useSession().modules.includes(module)) return children;
  return (
    <EmptyState
      icon={LuLayers}
      title={t("notInPlan")}
      description={t("moduleOff", { module: label("modules", module) })}
    />
  );
}
