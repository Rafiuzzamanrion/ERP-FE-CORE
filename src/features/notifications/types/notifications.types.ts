import type { ListQuery } from "@/types/api";

/** Named so that it does not shadow the browser's own Notification. */
export interface AppNotification {
  id: string;
  tenant_id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

export interface NotificationListQuery extends ListQuery {
  unread_only?: boolean;
}
