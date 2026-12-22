"use client";

import { useTranslations } from "next-intl";
import { LuLogOut } from "react-icons/lu";

import { useSessionStore } from "@/components/providers/session-provider";
import {
  AvatarWithName,
  initialsOf,
} from "@/components/shared/avatar-with-name";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/lib/toast";

import { useGetMeQuery } from "../auth.api";

export function UserMenu() {
  const t = useTranslations();
  const store = useSessionStore();
  const { data: me } = useGetMeQuery();

  const signOut = () =>
    store.signOut().catch(() => toast.error(t("errors.NETWORK_ERROR")));

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full">
          <Avatar>
            <AvatarFallback className="bg-accent text-xs font-medium text-accent-foreground">
              {me ? initialsOf(me.user.name) : null}
            </AvatarFallback>
          </Avatar>
          {/* Added to the initials, not instead of them: voice control needs what is visible. */}
          <span className="sr-only">{t("shell.account")}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {me ? (
          <>
            <DropdownMenuLabel className="font-normal">
              <AvatarWithName name={me.user.name} detail={me.user.email} />
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem onSelect={signOut}>
          <LuLogOut aria-hidden />
          {t("shell.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
