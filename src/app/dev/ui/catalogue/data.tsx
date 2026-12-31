"use client";

import { useMemo, useState } from "react";
import { LuCircleAlert, LuUserPlus } from "react-icons/lu";

import {
  AvatarWithName,
  PictureAvatar,
} from "@/components/shared/avatar-with-name";
import { SeriesMark } from "@/components/shared/chart/series-mark";
import {
  ChecklistCard,
  type ChecklistItem,
} from "@/components/shared/checklist-card";
import { Code } from "@/components/shared/code";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/data-table";
import {
  filterRules,
  useTableParams,
} from "@/components/shared/data-table/use-table-params";
import { DateTime } from "@/components/shared/date-time";
import { DetailsList } from "@/components/shared/details-list";
import { FilterBar } from "@/components/shared/filter-bar";
import { Money } from "@/components/shared/money";
import { SectionCard } from "@/components/shared/section-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { TableFrame, TableScroll } from "@/components/shared/table-frame";
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
} from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/lib/toast";

import { Demo, Group, HOVERED, Pair, State } from "./parts";

interface Person {
  id: string;
  name: string;
  email: string;
  salary: number;
  joined: string;
  isActive: boolean;
}

const names = [
  "Rahim Uddin",
  "Fatema Akter",
  "Kamal Hossain",
  "Nusrat Jahan",
  "Tanvir Ahmed",
  "Sadia Islam",
  "Arif Chowdhury",
];
const people: Person[] = Array.from({ length: 43 }, (_, index) => {
  const name = names[index % names.length] ?? "";
  return {
    id: String(index + 1),
    name: `${name} ${index + 1}`,
    email: `${name.split(" ")[0]?.toLowerCase()}${index + 1}@example.com`,
    salary: 3_500_000 + index * 125_050,
    joined: new Date(Date.UTC(2026, index % 12, 3, 4)).toISOString(),
    isActive: index % 4 !== 0,
  };
});

const columns: DataTableColumn<Person>[] = [
  {
    accessorKey: "name",
    header: "Name",
    enableSorting: true,
    cell: ({ row }) => (
      <AvatarWithName name={row.original.name} detail={row.original.email} />
    ),
  },
  {
    accessorKey: "isActive",
    header: "Status",
    cell: ({ row }) => (
      <StatusBadge tone={row.original.isActive ? "success" : "neutral"}>
        {row.original.isActive ? "Active" : "Deactivated"}
      </StatusBadge>
    ),
  },
  {
    accessorKey: "salary",
    header: "Salary",
    meta: { align: "end" },
    enableSorting: true,
    cell: ({ row }) => <Money amount={row.original.salary} />,
  },
  {
    accessorKey: "joined",
    header: "Joined",
    cell: ({ row }) => <DateTime value={row.original.joined} />,
  },
];

const filters = [
  {
    key: "status",
    label: "Status",
    options: [
      { value: "active", label: "Active" },
      { value: "deactivated", label: "Deactivated" },
    ],
  },
];

const KNOWN = {
  filters: {
    search: filterRules.search,
    status: filterRules.oneOf(["active", "deactivated"]),
  },
  sorts: ["name", "salary"],
};

/** Does in the browser what the API does for a real table. */
function TableDemo() {
  const params = useTableParams(KNOWN);
  const { page, limit, sort } = params;
  const { search = "", status } = params.filters;
  const { rows, total } = useMemo(() => {
    const found = people.filter(
      (person) =>
        person.name.toLowerCase().includes(search.toLowerCase()) &&
        (!status || person.isActive === (status === "active"))
    );
    if (sort) {
      const direction = sort.desc ? -1 : 1;
      found.sort((a, b) =>
        sort.id === "salary"
          ? (a.salary - b.salary) * direction
          : a.name.localeCompare(b.name) * direction
      );
    }
    return {
      rows: found.slice((page - 1) * limit, page * limit),
      total: found.length,
    };
  }, [page, limit, sort, search, status]);

  return (
    <DataTable
      label="People"
      columns={columns}
      data={rows}
      params={params}
      meta={{ page, limit, total, total_pages: Math.ceil(total / limit) }}
      onRefresh={() => toast.info("Refreshed")}
      toolbar={
        <FilterBar
          filters={filters}
          values={params.filters}
          onChange={params.setFilters}
        />
      }
      rowActions={[
        { label: "Open", onSelect: (row) => toast.info(row.name) },
        {
          label: "Remove",
          isDestructive: true,
          onSelect: (row) => toast.error(row.name),
        },
      ]}
      bulkActions={(selected) => (
        <Button size="sm" onClick={() => toast.info(String(selected.length))}>
          Export
        </Button>
      )}
    />
  );
}

function TableState({ state }: { state: "loading" | "empty" | "error" }) {
  const params = useTableParams();
  return (
    <DataTable
      label={`People, ${state}`}
      columns={columns}
      data={[]}
      meta={undefined}
      params={{ ...params, filters: {} }}
      isLoading={state === "loading"}
      error={state === "error" ? { status: 500 } : undefined}
    />
  );
}

const tasks: ChecklistItem[] = [
  {
    id: "contract",
    title: "Contract signed",
    detail: "Rahim Uddin",
    icon: LuUserPlus,
    tone: "info",
    isDone: true,
  },
  {
    id: "bank",
    title: "Bank account missing",
    detail: "Fatema Akter",
    icon: LuCircleAlert,
    tone: "warning",
    isDone: false,
  },
];

const sizes = ["sm", "md", "default", "lg"] as const;

export function Data() {
  const [items, setItems] = useState(tasks);
  return (
    <Group
      id="data"
      title="Data"
      description="Paging, sorting and filters of the first table live in the address."
    >
      <TableDemo />
      <TableFrame>
        <TableScroll label="Rows">
          <Table aria-label="Rows">
            <TableHeader>
              <TableRow>
                <TableHead>Row</TableHead>
                <TableHead>Height</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>Rest</TableCell>
                <TableCell>52 px</TableCell>
              </TableRow>
              <TableRow className={HOVERED}>
                <TableCell>Hover</TableCell>
                <TableCell>52 px</TableCell>
              </TableRow>
              <TableRow data-state="selected">
                <TableCell>Selected</TableCell>
                <TableCell>52 px</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableScroll>
      </TableFrame>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <TableState state="loading" />
        <TableState state="empty" />
        <TableState state="error" />
      </div>
      <Pair>
        <SectionCard
          title="Section card"
          description="With a DetailsList"
          actions={<Button size="sm">Edit</Button>}
        >
          <DetailsList
            items={[
              { label: "Plan", value: "Trial" },
              { label: "Phone", value: null },
              { label: "Id", value: <Code>EMP-0042</Code> },
              {
                label: "Paid by",
                value: (
                  <span className="flex items-center gap-2">
                    <SeriesMark series={1} /> bKash
                  </span>
                ),
              },
            ]}
          />
        </SectionCard>
        <ChecklistCard
          title="Before the first day"
          description="Everything has to be ticked."
          items={items}
          onToggle={(id, isDone) =>
            setItems((all) =>
              all.map((item) => (item.id === id ? { ...item, isDone } : item))
            )
          }
          onOpen={(id) => toast.info(id)}
        />
        <Demo name="ui/avatar, shared/avatar-with-name">
          {sizes.map((size) => (
            <State key={size} name={size}>
              <Avatar size={size}>
                <AvatarFallback>RU</AvatarFallback>
              </Avatar>
            </State>
          ))}
          <State name="Badge">
            <Avatar className="overflow-visible">
              <AvatarFallback>RU</AvatarFallback>
              <AvatarBadge />
            </Avatar>
          </State>
          <State name="Group">
            <AvatarGroup>
              <Avatar>
                <AvatarFallback>FA</AvatarFallback>
              </Avatar>
              <Avatar>
                <AvatarFallback>KH</AvatarFallback>
              </Avatar>
              <AvatarGroupCount>+3</AvatarGroupCount>
            </AvatarGroup>
          </State>
          <AvatarWithName name="Fatema Akter" detail="fatema@example.com" />
          <AvatarWithName variant="self" name="Sadia Karim" detail="You" />
          <PictureAvatar name="Dev Company" imageUrl={null} />
        </Demo>
        <Demo
          name="shared/date-time, shared/money, shared/code, ui/separator, ui/scroll-area"
          className="flex-col"
        >
          <DateTime value="2026-12-22T09:30:00Z" />
          <Money amount={12_345_678_90} />
          <Code>EMP-0042</Code>
          <Separator />
          <ScrollArea className="h-20 w-full">
            {names.map((name) => (
              <Button key={name} variant="ghost" size="sm" className="flex">
                {name}
              </Button>
            ))}
          </ScrollArea>
        </Demo>
      </Pair>
    </Group>
  );
}
