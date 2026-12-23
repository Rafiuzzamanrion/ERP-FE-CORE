"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { DateTime } from "@/components/shared/date-time";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLabel } from "@/hooks/use-label";
import type { ModuleCode } from "@/types/roles";

import type { TenantModule } from "../types/tenants.types";
import { ModuleBadge, moduleStateOf, type ModuleState } from "./tenant-badges";

interface ModulesTableProps {
  codes: readonly ModuleCode[];
  modules: TenantModule[];
  actions?: (code: ModuleCode, state: ModuleState) => ReactNode;
}

export function ModulesTable({ codes, modules, actions }: ModulesTableProps) {
  const t = useTranslations("tenants");
  const label = useLabel();
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table aria-label={t("modules")}>
        <TableHeader className="bg-muted">
          <TableRow>
            <TableHead>{t("columns.module")}</TableHead>
            <TableHead>{t("columns.status")}</TableHead>
            <TableHead>{t("columns.validUntil")}</TableHead>
            {actions ? (
              <TableHead>
                <span className="sr-only">{t("columns.actions")}</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {codes.map((code) => {
            const granted = modules.find((item) => item.module_code === code);
            const state = moduleStateOf(granted);
            const isGranted = state === "active" || state === "expired";
            return (
              <TableRow key={code}>
                <TableCell className="font-medium">
                  {label("modules", code)}
                </TableCell>
                <TableCell>
                  <ModuleBadge state={state} />
                </TableCell>
                <TableCell>
                  {!isGranted ? (
                    "–"
                  ) : granted?.valid_until ? (
                    <DateTime value={granted.valid_until} />
                  ) : (
                    t("noEndDate")
                  )}
                </TableCell>
                {actions ? (
                  <TableCell className="text-end">
                    {actions(code, state)}
                  </TableCell>
                ) : null}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
