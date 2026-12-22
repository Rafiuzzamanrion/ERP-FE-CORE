"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { LuBell, LuBellOff } from "react-icons/lu";

import { DateTime } from "@/components/shared/date-time";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

import { useLiveNotifications } from "../hooks/use-live-notifications";
import {
  useGetUnreadCountQuery,
  useListNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from "../notifications.api";

const MAX_SHOWN = 99;

function LatestNotifications() {
  const t = useTranslations("shell");
  const { data, isLoading, isError, refetch } = useListNotificationsQuery({
    limit: 10,
  });
  const [markRead] = useMarkNotificationReadMutation();

  if (isLoading) return <LoadingSkeleton className="p-4" count={3} />;
  if (isError) return <ErrorState className="py-8" onRetry={refetch} />;
  if (!data?.data.length) {
    return (
      <EmptyState
        className="border-none py-8"
        icon={LuBellOff}
        title={t("notificationsEmpty")}
      />
    );
  }
  return (
    <ScrollArea className="max-h-96 overflow-y-auto">
      <ul className="divide-y">
        {data.data.map((item) => (
          <li key={item.id}>
            <Button
              variant="ghost"
              className="h-auto w-full items-start justify-start gap-3 rounded-none px-4 py-3 text-start whitespace-normal"
              onClick={() => !item.read_at && void markRead(item.id)}
            >
              <span
                className={cn(
                  "mt-1.5 size-2 shrink-0 rounded-full",
                  !item.read_at && "bg-primary"
                )}
              />
              <span className="min-w-0 space-y-0.5">
                <span
                  className={cn(
                    "block",
                    item.read_at ? "font-normal" : "font-semibold"
                  )}
                >
                  {item.title}
                </span>
                {item.body ? (
                  <span className="block font-normal text-muted-foreground">
                    {item.body}
                  </span>
                ) : null}
                <DateTime
                  value={item.created_at}
                  format="relative"
                  className="text-xs font-normal text-muted-foreground"
                />
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}

export function NotificationsBell() {
  const t = useTranslations("shell");
  const [isOpen, setIsOpen] = useState(false);
  const { data: unread = 0 } = useGetUnreadCountQuery();
  const [markAllRead, { isLoading }] = useMarkAllNotificationsReadMutation();
  useLiveNotifications();

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={`${t("notifications")}. ${t("unread", { count: unread })}`}
        >
          <LuBell />
          {unread > 0 ? (
            <Badge
              aria-hidden
              className="absolute -end-0.5 -top-0.5 h-4.5 min-w-4.5 px-1 text-xs tabular-nums"
            >
              {unread > MAX_SHOWN ? `${MAX_SHOWN}+` : unread}
            </Badge>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        collisionPadding={16}
        align="end"
        className="w-88 max-w-[calc(100vw-1.5rem)] p-0"
        aria-label={t("notifications")}
      >
        <div className="flex h-12 items-center justify-between border-b ps-4 pe-2">
          <h2 className="text-sm font-semibold">{t("notifications")}</h2>
          {unread > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              disabled={isLoading}
              onClick={() => void markAllRead()}
            >
              {t("markAllRead")}
            </Button>
          ) : null}
        </div>
        <LatestNotifications />
      </PopoverContent>
    </Popover>
  );
}
