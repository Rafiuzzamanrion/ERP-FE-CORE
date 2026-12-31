"use client";

import { useSessionStore } from "@/components/providers/session-provider";
import { useSocketEvent } from "@/components/providers/socket-provider";
import { toast } from "@/lib/toast";
import { baseApi } from "@/redux/base-api";
import { useAppDispatch } from "@/redux/hooks";

/** Shows a notification the moment it is sent, and brings the lists up to date. */
export function useLiveNotifications() {
  const dispatch = useAppDispatch();
  const store = useSessionStore();
  useSocketEvent("notification", (notification) => {
    toast.info(notification.title, { id: notification.id });
    dispatch(baseApi.util.invalidateTags(["Notification"]));
    if (notification.type.startsWith("approvals.")) {
      dispatch(baseApi.util.invalidateTags(["Approval", "Lifecycle"]));
    }
    if (notification.type === "user.roles") {
      // The menu depends on the new roles. A failure is not worth a message: the next
      // regular check brings them too.
      store.refresh().catch(() => undefined);
      dispatch(baseApi.util.invalidateTags(["Me"]));
    }
  });
}
