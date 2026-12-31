"use client";

import { useTranslations } from "next-intl";
import { LuMonitorSmartphone } from "react-icons/lu";

import { DateTime } from "@/components/shared/date-time";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { StatusBadge } from "@/components/shared/status-badge";
import { useConfirm } from "@/components/shared/use-confirm";
import { Button } from "@/components/ui/button";
import { useApiAction } from "@/hooks/use-api-action";
import { deviceName } from "@/lib/user-agent";

import { useEndSessionMutation, useListSessionsQuery } from "../auth.api";

/** Where this person is signed in. The API puts the current session first. */
export function SessionsList() {
  const t = useTranslations("account");
  const { data, isLoading, error, refetch } = useListSessionsQuery();
  const [end] = useEndSessionMutation();
  const { ask, dialog } = useConfirm();
  const act = useApiAction();

  if (isLoading) return <LoadingSkeleton count={2} />;
  if (error || !data) return <ErrorState error={error} onRetry={refetch} />;
  return (
    <>
      <ul className="divide-y">
        {data.map((session) => {
          const device = deviceName(session.user_agent) ?? t("unknownDevice");
          return (
            <li
              key={session.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0"
            >
              <LuMonitorSmartphone
                className="size-5 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <div className="min-w-0 flex-1 space-y-0.5 text-sm">
                <p className="font-medium">{device}</p>
                <p className="text-muted-foreground">
                  {session.ip ? `${session.ip} · ` : null}
                  {t("lastSeen")}{" "}
                  <DateTime value={session.last_seen_at} format="relative" />
                </p>
              </div>
              {session.current ? (
                <StatusBadge tone="success">{t("thisDevice")}</StatusBadge>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`${t("endSession.submit")}: ${device}`}
                  onClick={() =>
                    ask({
                      title: t("endSession.title"),
                      description: t("endSession.description", { device }),
                      confirmLabel: t("endSession.submit"),
                      isDestructive: true,
                      run: () => act(end(session.id), t("endSession.done")),
                    })
                  }
                >
                  {t("endSession.submit")}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {dialog}
    </>
  );
}
