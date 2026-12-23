import type { ListQuery } from "@/types/api";

/** Named so that it does not shadow the browser's own Notification. */
export interface AppNotification {
  id: string;
  /** None in the inbox of platform staff. */
  tenant_id: string | null;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

/** Whose inbox: the person's in the current company, or as platform staff. */
export type NotificationArea = "tenant" | "platform";

export interface NotificationListQuery extends ListQuery {
  unread_only?: boolean;
}
