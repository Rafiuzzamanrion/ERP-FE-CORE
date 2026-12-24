"use client";

import { useTranslations } from "next-intl";
import { LuChevronDown, LuLoaderCircle } from "react-icons/lu";

import { initialsOf } from "@/components/shared/avatar-with-name";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { badgeColor } from "@/lib/badge-color";
import { cn } from "@/lib/utils";

export interface Company {
  id: string;
  name: string;
  /** Such as the city and the number of people. */
  detail?: string;
  suspended?: boolean;
}

interface CompanyMenuProps {
  companies: Company[];
  currentId: string | null;
  isSwitching?: boolean;
  onSwitch: (id: string) => void;
}

function CompanyBadge({ id, name }: Pick<Company, "id" | "name">) {
  return (
    <Avatar className="rounded-sm">
      <AvatarFallback
        className={cn("rounded-sm text-[11px] font-bold", badgeColor(id))}
        aria-hidden
      >
        {initialsOf(name)}
      </AvatarFallback>
    </Avatar>
  );
}

/** The company of the sidebar, and the way to another one. */
export function CompanyMenu({
  companies,
  currentId,
  isSwitching = false,
  onSwitch,
}: CompanyMenuProps) {
  const t = useTranslations("shell");
  // A phone shows the names. A hidden tooltip would take the first Escape there.
  const { isMobile } = useSidebar();
  const current = companies.find(({ id }) => id === currentId);
  const name = current?.name ?? t("switchTenant");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          size="lg"
          variant="outline"
          tooltip={isMobile ? undefined : name}
          disabled={isSwitching}
          aria-busy={isSwitching}
          className="px-2.5"
        >
          {/* Before the name, not instead of it: voice control needs what is visible. */}
          {current ? (
            <span className="sr-only">{t("currentTenant")} </span>
          ) : null}
          <CompanyBadge id={current?.id ?? ""} name={name} />
          <span className="min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:sr-only">
            <span className="block truncate text-[13px] font-semibold">
              {name}
            </span>
            {current?.detail ? (
              <span className="block truncate text-[11px] text-muted-foreground">
                {current.detail}
              </span>
            ) : null}
          </span>
          {isSwitching ? (
            <LuLoaderCircle className="animate-spin" aria-hidden />
          ) : (
            <LuChevronDown
              className="size-4! text-muted-foreground group-data-[collapsible=icon]:hidden"
              aria-hidden
            />
          )}
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>{t("companies")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={currentId ?? ""}
          onValueChange={onSwitch}
        >
          {companies.map((company) => (
            <DropdownMenuRadioItem key={company.id} value={company.id}>
              <span className="truncate">{company.name}</span>
              {company.suspended ? (
                <span className="ms-auto text-xs text-muted-foreground">
                  {t("suspended")}
                </span>
              ) : null}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
