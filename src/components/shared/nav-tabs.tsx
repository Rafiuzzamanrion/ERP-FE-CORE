"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { isUnder } from "@/config/nav";

export interface NavTab {
  href: Route;
  label: string;
  /** A number behind the name. Zero shows nothing. */
  count?: number;
}

interface NavTabsProps {
  tabs: NavTab[];
  /** Names this set of tabs for screen readers. */
  label: string;
  className?: string;
}

/** Tabs that are pages: each one has its own address. */
export function NavTabs({ tabs, label, className }: NavTabsProps) {
  const pathname = usePathname();
  const active = tabs
    .filter((tab) => isUnder(pathname, tab.href))
    .sort((a, b) => b.href.length - a.href.length)[0];

  return (
    <Tabs value={active?.href ?? ""} className={className}>
      <ScrollArea>
        <TabsList variant="line" aria-label={label}>
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.href}
              value={tab.href}
              asChild
              // The page is the panel, so there is none to point at.
              aria-controls={undefined}
            >
              <Link href={tab.href}>
                {tab.label}{" "}
                {tab.count ? (
                  <Badge variant="secondary" className="tabular-nums">
                    {tab.count}
                  </Badge>
                ) : null}
              </Link>
            </TabsTrigger>
          ))}
        </TabsList>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </Tabs>
  );
}
