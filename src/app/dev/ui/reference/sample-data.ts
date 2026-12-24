import {
  LuArrowUp,
  LuCalendar,
  LuChartColumn,
  LuInbox,
  LuClock,
  LuHouse,
  LuSmartphone,
  LuSettings,
  LuUserPlus,
  LuUsers,
  LuWallet,
} from "react-icons/lu";

import type { Company } from "@/components/layout/company-menu";
import type { SidebarSection } from "@/components/layout/sidebar-frame";
import type { ChecklistItem } from "@/components/shared/checklist-card";
import type { Delta } from "@/components/shared/delta-chip";
import type { Step } from "@/components/shared/progress-steps";
import type { StatusTone } from "@/components/shared/status-badge";

/* Made-up numbers for the reference screen. Money is whole poisha, as everywhere. */

const taka = (amount: number) => amount * 100;
const crore = (amount: number) => Math.round(amount * 1_000_000_000);

export const runNumber = "2026-12";

export const company: Company = {
  id: "dev-company",
  name: "Dev Company",
  detail: "Dhaka · 248 people",
};

const here = "/dev/ui/reference";
export const menu: SidebarSection[] = [
  {
    key: "people",
    label: "People",
    items: [
      { key: "overview", label: "Overview", href: here, icon: LuHouse },
      {
        key: "employees",
        label: "Employees",
        href: here,
        icon: LuUsers,
        count: 248,
      },
      {
        key: "attendance",
        label: "Attendance",
        href: here,
        icon: LuClock,
      },
      { key: "leave", label: "Leave", href: here, icon: LuCalendar, count: 5 },
      {
        key: "payroll",
        label: "Payroll",
        href: here,
        icon: LuWallet,
        isActive: true,
      },
      {
        key: "approvals",
        label: "Approvals",
        href: here,
        icon: LuInbox,
        count: 7,
      },
      { key: "reports", label: "Reports", href: here, icon: LuChartColumn },
      { key: "settings", label: "Settings", href: here, icon: LuSettings },
    ],
  },
];

export const steps: Step[] = [
  { label: "Draft", detail: "Prepared 22 Dec" },
  { label: "In review", detail: "2 flags left" },
  { label: "Approved", detail: "Needs a 2nd person" },
  { label: "Paid", detail: "By 7 January" },
];

export const stats: {
  label: string;
  /** Poisha, or a plain number. */
  amount?: number;
  count?: number;
  delta: Delta;
  history: number[];
}[] = [
  {
    label: "Net pay",
    amount: taka(18_462_350),
    delta: { label: "+3.2%", direction: "up" },
    history: [152, 154, 155, 161, 163, 162, 166, 170, 174, 177, 179, 185],
  },
  {
    label: "Employer cost",
    amount: taka(20_310_900),
    delta: { label: "+2.8%", direction: "up" },
    history: [168, 169, 172, 177, 178, 179, 182, 186, 190, 193, 195, 203],
  },
  {
    label: "Employees paid",
    count: 248,
    delta: { label: "+3", direction: "up" },
    history: [214, 218, 218, 224, 228, 230, 232, 234, 238, 240, 242, 248],
  },
  {
    label: "Average net pay",
    amount: taka(74_445),
    delta: { label: "+0.9%", direction: "up" },
    history: [700, 703, 709, 715, 718, 719, 723, 728, 731, 734, 737, 744],
  },
];

export const trend = {
  year: [
    ["Jan", 1.52],
    ["Feb", 1.54],
    ["Mar", 1.55],
    ["Apr", 1.61],
    ["May", 1.63],
    ["Jun", 1.62],
    ["Jul", 1.66],
    ["Aug", 1.7],
    ["Sep", 1.74],
    ["Oct", 1.77],
    ["Nov", 1.79],
    ["Dec", 1.846235],
  ] as const,
  years: [
    ["2024", 1.18],
    ["2025", 1.46],
    ["2026", 1.846235],
  ] as const,
};

export const toPoints = (
  points: readonly (readonly [string, number])[]
): { period: string; pay: number }[] =>
  points.map(([period, amount]) => ({ period, pay: crore(amount) }));

export const channels = [
  { key: "bank", label: "Bank transfer", value: taka(11_446_657) },
  { key: "bkash", label: "bKash", value: taka(3_877_094) },
  { key: "nagad", label: "Nagad", value: taka(1_661_611) },
  { key: "cash", label: "Cash", value: taka(1_476_988) },
];

export interface PayRow {
  id: string;
  name: string;
  team: string;
  november: number | null;
  december: number;
  change: Delta | null;
  /** The main one, for the colour. */
  channel: string;
  paidTo: string;
  status: { label: string; tone: StatusTone };
}

const flagged = { label: "Flagged", tone: "warning" } as const;
const ready = { label: "Ready", tone: "success" } as const;

export const rows: PayRow[] = [
  {
    id: "1",
    name: "Rahim Uddin",
    team: "Sales",
    november: taka(62_000),
    december: taka(85_560),
    change: { label: "+38.0%", direction: "up", good: "down" },
    channel: "bank",
    paidTo: "City Bank ··4521",
    status: flagged,
  },
  {
    id: "2",
    name: "Nusrat Jahan",
    team: "Finance",
    november: taka(54_300),
    december: taka(54_300),
    change: { label: "0.0%", direction: "flat" },
    channel: "bkash",
    paidTo: "bKash + Bank",
    status: flagged,
  },
  {
    id: "3",
    name: "Tanvir Ahmed",
    team: "Engineering",
    november: null,
    december: taka(70_000),
    change: null,
    channel: "bank",
    paidTo: "BRAC Bank ··0912",
    status: ready,
  },
  {
    id: "4",
    name: "Farhana Akter",
    team: "Operations",
    november: taka(31_250),
    december: taka(36_480),
    change: { label: "+16.7%", direction: "up", good: "down" },
    channel: "nagad",
    paidTo: "Nagad ··233",
    status: flagged,
  },
  {
    id: "5",
    name: "Mahmudul Hasan",
    team: "Operations",
    november: taka(29_800),
    december: taka(30_100),
    change: { label: "+1.0%", direction: "flat" },
    channel: "cash",
    paidTo: "Cash",
    status: ready,
  },
  {
    id: "6",
    name: "Sumaiya Rahman",
    team: "People",
    november: taka(48_000),
    december: taka(48_000),
    change: { label: "0.0%", direction: "flat" },
    channel: "bkash",
    paidTo: "bKash ··614",
    status: ready,
  },
];

export const flags: ChecklistItem[] = [
  {
    id: "raise",
    title: "Net pay up 38%",
    detail: "Rahim Uddin · promoted on 1 Dec",
    icon: LuArrowUp,
    tone: "warning",
    isDone: true,
  },
  {
    id: "number",
    title: "bKash number changed",
    detail: "Nusrat Jahan · change approved 12 Dec",
    icon: LuSmartphone,
    tone: "destructive",
    isDone: false,
  },
  {
    id: "overtime",
    title: "Overtime above 60 h a week",
    detail: "3 employees · Operations",
    icon: LuClock,
    tone: "warning",
    isDone: false,
  },
  {
    id: "joiner",
    title: "New joiner paid a full month",
    detail: "Tanvir Ahmed · joined 3 Dec",
    icon: LuUserPlus,
    tone: "info",
    isDone: true,
  },
];
