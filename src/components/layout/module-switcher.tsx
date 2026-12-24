"use client";

import { useTranslations } from "next-intl";

import { SegmentedControl } from "@/components/shared/segmented-control";
import { activeModule, moduleTabs } from "@/config/modules";
import type { ModuleCode } from "@/types/roles";

interface ModuleSwitcherProps {
  /** The codes of the modules that the company has. */
  owned: string[];
  picked: ModuleCode | null;
  onPick: (code: ModuleCode) => void;
}

export function ModuleSwitcher({ owned, picked, onPick }: ModuleSwitcherProps) {
  const t = useTranslations("shell");
  return (
    <SegmentedControl
      variant="sidebar"
      label={t("modulesLabel")}
      value={activeModule(picked, owned)}
      onChange={onPick}
      options={moduleTabs.map(({ code, key }) => ({
        value: code,
        label: t(`modules.${key}`),
        unavailable: owned.includes(code) ? undefined : t("notInPlan"),
      }))}
    />
  );
}
