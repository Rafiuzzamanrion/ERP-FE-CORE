"use client";

import Link from "next/link";
import { useState } from "react";

import { NavTabs } from "@/components/shared/nav-tabs";
import { PageHeader } from "@/components/shared/page-header";
import { Pagination } from "@/components/shared/pagination";
import { SectionHeader } from "@/components/shared/section-header";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { Demo, Group, Pair } from "./parts";

export function Navigation() {
  const [page, setPage] = useState(5);
  return (
    <Group id="navigation" title="Navigation">
      <Demo name="shared/page-header" className="block">
        <PageHeader
          title="Users"
          description="The buttons line up with the title."
          status={<StatusBadge tone="warning">In review</StatusBadge>}
          meta="Run 2026-12"
          actions={
            <>
              <Button variant="outline">Export</Button>
              <Button>Invite user</Button>
            </>
          }
        />
      </Demo>
      <Pair>
        <Demo name="shared/nav-tabs">
          <NavTabs
            label="Example tabs"
            tabs={[
              { href: "/dev/ui", label: "Overview" },
              { href: "/login", label: "Login", count: 3 },
              { href: "/register", label: "Register" },
            ]}
          />
        </Demo>
        <Demo name="ui/tabs">
          <Tabs defaultValue="one">
            <TabsList aria-label="Example">
              <TabsTrigger value="one">First</TabsTrigger>
              <TabsTrigger value="two">Second</TabsTrigger>
              <TabsTrigger value="three" disabled>
                Disabled
              </TabsTrigger>
            </TabsList>
            <TabsContent value="one">The first panel.</TabsContent>
            <TabsContent value="two">The second panel.</TabsContent>
          </Tabs>
        </Demo>
        <Demo name="ui/breadcrumb">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/dev/ui">Settings</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator>/</BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbPage>Users</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </Demo>
        <Demo name="ui/kbd, shared/section-header" className="flex-col">
          <KbdGroup>
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
          <SectionHeader
            title="Section header"
            description="Above a part of a page."
          />
        </Demo>
      </Pair>
      <Demo name="ui/pagination, shared/pagination" className="block">
        <Pagination
          meta={{ page, limit: 20, total: 190, total_pages: 10 }}
          onPageChange={setPage}
          onLimitChange={() => setPage(1)}
        />
      </Demo>
    </Group>
  );
}
