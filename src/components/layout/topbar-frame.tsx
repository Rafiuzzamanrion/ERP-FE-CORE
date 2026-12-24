"use client";

import type { Route } from "next";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Fragment, type ReactNode } from "react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href?: Route;
}

interface TopbarFrameProps {
  crumbs: Crumb[];
  /** Search, theme and notifications, at the end of the bar. */
  children: ReactNode;
}

/** The look of the top bar: part of the page, and filled only so that rows can scroll under it. */
export function TopbarFrame({ crumbs, children }: TopbarFrameProps) {
  const t = useTranslations("nav");
  const { open } = useSidebar();
  return (
    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-3 border-b bg-background px-4 sm:px-6 xl:px-8">
      {/* An open sidebar is closed at its edge, or with Ctrl B. */}
      <SidebarTrigger
        aria-label={t("toggle")}
        className={cn("size-9", open && "xl:hidden")}
      />
      {crumbs.length > 0 ? (
        <Breadcrumb
          aria-label={t("breadcrumb")}
          className="hidden min-w-0 sm:block"
        >
          <BreadcrumbList className="flex-nowrap text-[13px]">
            {crumbs.map(({ label, href }, index) => {
              const isLast = index === crumbs.length - 1;
              return (
                <Fragment key={label}>
                  {index > 0 ? (
                    <BreadcrumbSeparator>/</BreadcrumbSeparator>
                  ) : null}
                  <BreadcrumbItem className="whitespace-nowrap">
                    {href ? (
                      <BreadcrumbLink asChild>
                        <Link href={href}>{label}</Link>
                      </BreadcrumbLink>
                    ) : isLast ? (
                      <BreadcrumbPage className="font-semibold">
                        {label}
                      </BreadcrumbPage>
                    ) : (
                      label
                    )}
                  </BreadcrumbItem>
                </Fragment>
              );
            })}
          </BreadcrumbList>
        </Breadcrumb>
      ) : null}
      <div className="ms-auto flex min-w-0 items-center gap-2.5">
        {children}
      </div>
    </header>
  );
}
