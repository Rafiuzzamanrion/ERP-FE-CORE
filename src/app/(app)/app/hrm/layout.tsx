import { ModuleGate } from "@/components/layout/module-gate";

export default function HrmLayout({ children }: LayoutProps<"/app/hrm">) {
  return <ModuleGate module="hrm">{children}</ModuleGate>;
}
