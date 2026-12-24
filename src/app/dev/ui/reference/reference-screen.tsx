"use client";

import { useState } from "react";
import { LuCalendarDays, LuBell, LuCheck, LuFileText } from "react-icons/lu";

import { CommandSearch } from "@/components/layout/command-search";
import { CompanyMenu } from "@/components/layout/company-menu";
import { ModuleSwitcher } from "@/components/layout/module-switcher";
import { ShellMain } from "@/components/layout/shell-main";
import { ShellProvider } from "@/components/layout/shell-provider";
import { SidebarFrame } from "@/components/layout/sidebar-frame";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { TopbarFrame } from "@/components/layout/topbar-frame";
import { AvatarWithName } from "@/components/shared/avatar-with-name";
import { ChartCard } from "@/components/shared/chart-card";
import { ChecklistCard } from "@/components/shared/checklist-card";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/data-table";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { SeriesMark } from "@/components/shared/chart/series-mark";
import { DeltaChip } from "@/components/shared/delta-chip";
import { IconButton } from "@/components/shared/icon-button";
import { Money } from "@/components/shared/money";
import { PageHeader } from "@/components/shared/page-header";
import { ProgressSteps } from "@/components/shared/progress-steps";
import { SearchInput } from "@/components/shared/search-input";
import { SectionHeader } from "@/components/shared/section-header";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney } from "@/lib/money";
import { toast } from "@/lib/toast";

import {
  channels,
  company,
  flags,
  menu,
  rows,
  runNumber,
  stats,
  steps,
  toPoints,
  trend,
  type PayRow,
} from "./sample-data";

/* This page is a tool for developers, so its text is not in the messages. */

const whole = (amount: number) => formatMoney(amount, "BDT", 0);
const pretend = () => toast.info("This is only a picture of a page");

const columns: DataTableColumn<PayRow>[] = [
  {
    id: "name",
    header: "Employee",
    enableHiding: false,
    cell: ({ row: { original } }) => (
      <AvatarWithName name={original.name} detail={original.team} />
    ),
  },
  {
    id: "november",
    header: "November",
    enableHiding: false,
    meta: { align: "end" },
    cell: ({ row: { original } }) =>
      original.november === null ? (
        "–"
      ) : (
        <Money
          isWhole
          amount={original.november}
          className="text-muted-foreground"
        />
      ),
  },
  {
    id: "december",
    header: "December",
    enableHiding: false,
    meta: { align: "end" },
    cell: ({ row: { original } }) => (
      <Money isWhole amount={original.december} className="font-semibold" />
    ),
  },
  {
    id: "change",
    header: "Change",
    enableHiding: false,
    meta: { align: "end" },
    cell: ({ row: { original } }) =>
      original.change ? (
        <DeltaChip {...original.change} />
      ) : (
        <StatusBadge tone="info">New</StatusBadge>
      ),
  },
  {
    id: "paidTo",
    header: "Paid to",
    enableHiding: false,
    cell: ({ row: { original } }) => (
      <span className="flex items-center gap-2">
        <SeriesMark
          series={channels.findIndex(({ key }) => key === original.channel)}
          className="size-2"
        />
        {original.paidTo}
      </span>
    ),
  },
  {
    id: "status",
    header: "Status",
    enableHiding: false,
    cell: ({ row: { original } }) => (
      <StatusBadge tone={original.status.tone}>
        {original.status.label}
      </StatusBadge>
    ),
  },
];

function Employees() {
  const params = useTableParams();
  const [search, setSearch] = useState("");
  const found = rows.filter(({ name }) =>
    name.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <DataTable
      label="Employees in this run"
      columns={columns}
      data={found}
      meta={undefined}
      params={params}
      heading={
        <SectionHeader
          title="Employees in this run"
          className="items-center border-b px-5 py-3"
          actions={
            <>
              <SearchInput
                label="Find employee"
                value={search}
                onSearch={setSearch}
                className="w-44"
              />
              <Button variant="link" className="px-0" onClick={pretend}>
                View all 248
              </Button>
            </>
          }
        />
      }
    />
  );
}

export function ReferenceScreen() {
  const [period, setPeriod] = useState<keyof typeof trend>("year");
  const [items, setItems] = useState(flags);

  return (
    <ShellProvider>
      <SidebarFrame
        homeHref="/dev/ui"
        company={
          <CompanyMenu
            companies={[company]}
            currentId={company.id}
            onSwitch={pretend}
          />
        }
        modules={
          <ModuleSwitcher owned={["hrm"]} picked="hrm" onPick={pretend} />
        }
        sections={menu}
        notice={{
          icon: LuCalendarDays,
          title: "Payday in 15 days",
          text: "Bank files must reach banks by 5 January.",
        }}
        person={
          <AvatarWithName
            variant="self"
            name="Sadia Karim"
            detail="Payroll officer"
            className="px-1.5"
          />
        }
      />
      <ShellMain
        topbar={
          <TopbarFrame
            crumbs={[
              { label: "HRM" },
              { label: "Payroll" },
              { label: "December 2026" },
            ]}
          >
            <CommandSearch
              sections={menu.map((section) => ({
                ...section,
                items: section.items.map((item) => ({
                  ...item,
                  onSelect: pretend,
                })),
              }))}
            />
            <ThemeToggle />
            <IconButton
              variant="outline"
              label="Notifications, 3 new"
              hasDot
              onClick={pretend}
            >
              <LuBell />
            </IconButton>
          </TopbarFrame>
        }
      >
        <PageHeader
          status={<StatusBadge tone="warning">In review</StatusBadge>}
          meta={`Run #${runNumber} · prepared by Sadia Karim`}
          title="December 2026 payroll"
          actions={
            <>
              <Button variant="outline" onClick={pretend}>
                <LuFileText aria-hidden />
                Payslip preview
              </Button>
              <Button variant="outline" onClick={pretend}>
                Send back
              </Button>
              <Button onClick={pretend}>
                <LuCheck aria-hidden />
                Approve run
              </Button>
            </>
          }
        />
        <Card>
          <CardContent>
            <ProgressSteps label="Payroll run" steps={steps} current={1} />
          </CardContent>
        </Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, amount, count, delta, history }) => (
            <StatCard
              key={label}
              label={label}
              value={
                amount === undefined ? count : <Money isWhole amount={amount} />
              }
              delta={delta}
              history={history}
              footnote="vs November 2026"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
          <ChartCard
            type="area"
            title="Net pay trend"
            data={toPoints(trend[period])}
            category={{ key: "period", label: "Period" }}
            series={[{ key: "pay", label: "Net pay" }]}
            formatValue={whole}
            headline={{
              value: "৳1.85 Cr",
              label: "this month · highest this year",
            }}
            action={
              <SegmentedControl
                label="Period"
                value={period}
                onChange={setPeriod}
                options={[
                  { value: "year", label: "12 months" },
                  { value: "years", label: "3 years" },
                ]}
              />
            }
          />
          <ChartCard
            type="donut"
            title="Disbursement by channel"
            action="4 files ready"
            data={channels}
            center={{ label: "248 people", value: "4 channels" }}
            note="Salary files are made per channel. Split salaries show in more than one."
            formatValue={whole}
          />
        </div>
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Employees />
          <ChecklistCard
            title="Flags to sign off"
            description="Approve unlocks when every flag is ticked with a note."
            items={items}
            onToggle={(id, isDone) =>
              setItems((all) =>
                all.map((item) => (item.id === id ? { ...item, isDone } : item))
              )
            }
            onOpen={pretend}
          />
        </div>
      </ShellMain>
    </ShellProvider>
  );
}
