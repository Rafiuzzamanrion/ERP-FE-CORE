"use client";

import { useTranslations } from "next-intl";
import { LuBellOff } from "react-icons/lu";

import { ListError } from "@/components/shared/data-table/list-error";
import {
  filterRules,
  useTableParams,
} from "@/components/shared/data-table/use-table-params";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterBar } from "@/components/shared/filter-bar";
import { LoadingButton } from "@/components/shared/loading-button";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { Card } from "@/components/ui/card";
import { useApiAction } from "@/hooks/use-api-action";

import {
  useGetUnreadCountQuery,
  useListNotificationsQuery,
  useMarkAllNotificationsReadMutation,
} from "../notifications.api";
import type { NotificationArea } from "../types/notifications.types";
import { NotificationItem } from "./notification-item";

const KNOWN = { filters: { show: filterRules.oneOf(["unread"]) } };

/** The bell listens for new ones, and reloads this list too. */
export function NotificationsScreen({ area }: { area: NotificationArea }) {
  const t = useTranslations("notifications");
  const tp = useTranslations(
    area === "platform" ? "pages.platformNotifications" : "pages.notifications"
  );
  const params = useTableParams(KNOWN);
  const { page, limit } = params;
  const isUnreadOnly = params.filters.show === "unread";
  const { data, isLoading, error, refetch } = useListNotificationsQuery({
    area,
    query: { page, limit, unread_only: isUnreadOnly || undefined },
  });
  const { data: unread = 0 } = useGetUnreadCountQuery(area);
  const [markAll, { isLoading: isMarking }] =
    useMarkAllNotificationsReadMutation();
  const act = useApiAction();

  const list = () => {
    if (isLoading) return <LoadingSkeleton className="p-6" />;
    if (error)
      return (
        <ListError error={error} onRetry={refetch} onClear={params.clear} />
      );
    if (!data?.data.length) {
      return (
        <EmptyState
          className="border-none"
          icon={LuBellOff}
          title={t(isUnreadOnly ? "noUnread" : "empty")}
        />
      );
    }
    return (
      <ul className="divide-y">
        {data.data.map((item) => (
          <li key={item.id}>
            <NotificationItem area={area} item={item} />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <>
      <PageHeader
        title={tp("title")}
        description={tp("description")}
        actions={
          unread > 0 ? (
            <LoadingButton
              variant="outline"
              isLoading={isMarking}
              onClick={() => void act(markAll(area), t("allRead"))}
            >
              {t("markAllRead")}
            </LoadingButton>
          ) : null
        }
      />
      <FilterBar
        hasSearch={false}
        values={params.filters}
        onChange={params.setFilters}
        filters={[
          {
            key: "show",
            label: t("show"),
            options: [{ value: "unread", label: t("unread") }],
          },
        ]}
      />
      <Card className="overflow-hidden p-0">{list()}</Card>
      {data && !error ? (
        <Pagination
          meta={data.meta}
          onPageChange={params.setPage}
          onLimitChange={params.setLimit}
        />
      ) : null}
    </>
  );
}
