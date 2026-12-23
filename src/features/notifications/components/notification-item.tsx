"use client";

import { DateTime } from "@/components/shared/date-time";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { useMarkNotificationReadMutation } from "../notifications.api";
import type {
  AppNotification,
  NotificationArea,
} from "../types/notifications.types";

interface NotificationItemProps {
  area: NotificationArea;
  item: AppNotification;
}

/** Clicking it marks it as read. */
export function NotificationItem({ area, item }: NotificationItemProps) {
  const [markRead] = useMarkNotificationReadMutation();
  return (
    <Button
      variant="ghost"
      className="h-auto w-full items-start justify-start gap-3 rounded-none px-4 py-3 text-start whitespace-normal"
      onClick={() => !item.read_at && void markRead({ area, id: item.id })}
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
  );
}
