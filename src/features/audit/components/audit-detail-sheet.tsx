"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { DateTime } from "@/components/shared/date-time";
import { Code } from "@/components/shared/code";
import { DetailsList } from "@/components/shared/details-list";
import { TableFrame } from "@/components/shared/table-frame";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLabel } from "@/hooks/use-label";

import type { AuditArea, AuditLog } from "../types/audit.types";
import { isSignInEvent } from "../utils/sign-in";

function show(value: unknown): string {
  if (value === undefined || value === null || value === "") return "–";
  if (Array.isArray(value)) return value.map(show).join(", ") || "–";
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

interface AuditDetailSheetProps {
  area: AuditArea;
  log: AuditLog;
  onClose: () => void;
}

export function AuditDetailSheet({
  area,
  log,
  onClose,
}: AuditDetailSheetProps) {
  const t = useTranslations("audit");
  const label = useLabel();
  const isSignIn = isSignInEvent(log.action);
  const changes = Object.entries(log.changes);
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{label("auditActions", log.action)}</SheetTitle>
          <SheetDescription>
            <DateTime value={log.created_at} />
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-6 px-4 pb-6">
          <DetailsList
            items={[
              {
                label: t("columns.actor"),
                value: log.actor_name ?? t(isSignIn ? "notSignedIn" : "system"),
              },
              { label: t("email"), value: log.actor_email },
              {
                label: t("columns.entity"),
                value: label("entities", log.entity_type),
              },
              ...(log.entity_email
                ? [
                    {
                      label: t("account"),
                      value: `${log.entity_name} (${log.entity_email})`,
                    },
                  ]
                : []),
              { label: t("entityId"), value: <Code>{log.entity_id}</Code> },
              ...(area === "platform"
                ? [{ label: t("columns.tenant"), value: log.tenant_name }]
                : []),
              { label: t("ip"), value: <Code>{log.ip}</Code> },
              { label: t("request"), value: <Code>{log.request_id}</Code> },
            ]}
          />
          {area === "platform" && log.tenant_id ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/platform/tenants/${log.tenant_id}`}>
                {t("openCompany")}
              </Link>
            </Button>
          ) : null}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">{t("changes")}</h3>
            {changes.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("noChanges")}</p>
            ) : (
              <TableFrame className="rounded-lg shadow-none">
                <Table aria-label={t("changes")}>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("field")}</TableHead>
                      <TableHead>{t("before")}</TableHead>
                      <TableHead>{t("after")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {changes.map(([field, change]) => (
                      <TableRow key={field}>
                        <TableCell className="align-top font-medium whitespace-normal">
                          {label("auditFields", field)}
                        </TableCell>
                        <TableCell className="align-top wrap-anywhere whitespace-normal text-muted-foreground">
                          {show(change.before)}
                        </TableCell>
                        <TableCell className="align-top wrap-anywhere whitespace-normal">
                          {isSignIn && field === "reason"
                            ? label("auditReasons", show(change.after))
                            : show(change.after)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableFrame>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
