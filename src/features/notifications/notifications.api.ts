import { baseApi } from "@/redux/base-api";
import type { ApiResponse, Paginated } from "@/types/api";

import type {
  AppNotification,
  NotificationArea,
  NotificationListQuery,
} from "./types/notifications.types";

const inbox = (area: NotificationArea) =>
  area === "platform" ? "/platform/notifications" : "/notifications";

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listNotifications: build.query<
      Paginated<AppNotification>,
      { area: NotificationArea; query: NotificationListQuery }
    >({
      query: ({ area, query }) => ({ url: inbox(area), params: query }),
      providesTags: ["Notification"],
    }),
    getUnreadCount: build.query<number, NotificationArea>({
      query: (area) => `${inbox(area)}/unread-count`,
      transformResponse: (response: ApiResponse<{ unread: number }>) =>
        response.data.unread,
      providesTags: ["Notification"],
    }),
    markNotificationRead: build.mutation<
      void,
      { area: NotificationArea; id: string }
    >({
      query: ({ area, id }) => ({
        url: `${inbox(area)}/${id}/read`,
        method: "POST",
      }),
      invalidatesTags: ["Notification"],
    }),
    markAllNotificationsRead: build.mutation<void, NotificationArea>({
      query: (area) => ({ url: `${inbox(area)}/read-all`, method: "POST" }),
      invalidatesTags: ["Notification"],
    }),
  }),
});

export const {
  useListNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationsApi;
