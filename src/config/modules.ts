import type messages from "../../messages/en.json";
import type { ModuleCode } from "@/types/roles";

interface ModuleTab {
  code: ModuleCode;
  /** Key of the short name in the "shell.modules" messages. */
  key: keyof typeof messages.shell.modules;
}

/** The module switcher of the sidebar, in this order. */
export const moduleTabs: ModuleTab[] = [
  { code: "hrm", key: "hrm" },
  { code: "crm", key: "crm" },
  { code: "lms", key: "lms" },
  { code: "pos", key: "pos" },
];

/** The picked module, or the first one that the company has. */
export function activeModule(
  picked: ModuleCode | null,
  owned: string[]
): ModuleCode | null {
  if (picked && owned.includes(picked)) return picked;
  return moduleTabs.find(({ code }) => owned.includes(code))?.code ?? null;
}
