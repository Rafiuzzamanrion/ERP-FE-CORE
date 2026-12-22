import { baseApi } from "@/redux/base-api";
import type { ApiResponse, Paginated } from "@/types/api";

import type {
  AppNotification,
  NotificationListQuery,
} from "./types/notifications.types";

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listNotifications: build.query<
      Paginated<AppNotification>,
      NotificationListQuery
    >({
      query: (params) => ({ url: "/notifications", params }),
      providesTags: ["Notification"],
    }),
    getUnreadCount: build.query<number, void>({
      query: () => "/notifications/unread-count",
      transformResponse: (response: ApiResponse<{ unread: number }>) =>
        response.data.unread,
      providesTags: ["Notification"],
    }),
    markNotificationRead: build.mutation<void, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: "POST" }),
      invalidatesTags: ["Notification"],
    }),
    markAllNotificationsRead: build.mutation<void, void>({
      query: () => ({ url: "/notifications/read-all", method: "POST" }),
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
