"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { LuBell, LuBellOff } from "react-icons/lu";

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

import { useLiveNotifications } from "../hooks/use-live-notifications";
import {
  useGetUnreadCountQuery,
  useListNotificationsQuery,
  useMarkAllNotificationsReadMutation,
} from "../notifications.api";
import type { NotificationArea } from "../types/notifications.types";
import { NotificationItem } from "./notification-item";

const MAX_SHOWN = 99;

interface AreaProps {
  area: NotificationArea;
}

function LatestNotifications({ area }: AreaProps) {
  const t = useTranslations("shell");
  const { data, isLoading, isError, refetch } = useListNotificationsQuery({
    area,
    query: { limit: 10 },
  });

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
            <NotificationItem area={area} item={item} />
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}

export function NotificationsBell({ area }: AreaProps) {
  const t = useTranslations("shell");
  const [isOpen, setIsOpen] = useState(false);
  const { data: unread = 0 } = useGetUnreadCountQuery(area);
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
              onClick={() => void markAllRead(area)}
            >
              {t("markAllRead")}
            </Button>
          ) : null}
        </div>
        <LatestNotifications area={area} />
        <div className="border-t p-1">
          <Button variant="ghost" size="sm" className="w-full" asChild>
            <Link
              href={
                area === "platform"
                  ? "/platform/notifications"
                  : "/app/settings/notifications"
              }
              onClick={() => setIsOpen(false)}
            >
              {t("allNotifications")}
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
