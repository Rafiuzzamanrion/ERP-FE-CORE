"use client";

import type { Route } from "next";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { LuCircleUser, LuEllipsisVertical, LuLogOut } from "react-icons/lu";

import { useSessionStore } from "@/components/providers/session-provider";
import { AvatarWithName } from "@/components/shared/avatar-with-name";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/lib/toast";

import { useGetMeQuery } from "../auth.api";

export function UserMenu({ accountHref }: { accountHref: Route }) {
  const t = useTranslations();
  // A phone shows the names. A hidden tooltip would take the first Escape there.
  const { isMobile } = useSidebar();
  const store = useSessionStore();
  const { data: me } = useGetMeQuery();

  const signOut = () =>
    store.signOut().catch(() => toast.error(t("errors.NETWORK_ERROR")));

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          size="lg"
          tooltip={isMobile ? undefined : (me?.user.name ?? t("shell.account"))}
          className="px-1.5"
        >
          {me ? (
            <AvatarWithName
              variant="self"
              name={me.user.name}
              detail={me.user.email}
              imageUrl={me.user.avatar_url ?? undefined}
              className="flex-1 group-data-[collapsible=icon]:flex-none"
            />
          ) : (
            <Skeleton className="size-8 rounded-full" />
          )}
          <LuEllipsisVertical
            className="size-4! text-muted-foreground group-data-[collapsible=icon]:hidden"
            aria-hidden
          />
          {/* Added to the name, not instead of it: voice control needs what is visible. */}
          <span className="sr-only">{t("shell.account")}</span>
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-64">
        {me ? (
          <>
            <DropdownMenuLabel className="font-normal">
              <AvatarWithName
                name={me.user.name}
                detail={me.user.email}
                imageUrl={me.user.avatar_url ?? undefined}
              />
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem asChild>
          <Link href={accountHref}>
            <LuCircleUser aria-hidden />
            {t("nav.items.account")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={signOut}>
          <LuLogOut aria-hidden />
          {t("shell.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
