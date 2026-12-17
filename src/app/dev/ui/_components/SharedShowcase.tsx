"use client";

import { useState } from "react";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import {
  Activity,
  Bell,
  Eye,
  LayoutGrid,
  List,
  Trash2,
  Users,
} from "lucide-react";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import DashboardSkeleton from "@/components/shared/DashboardSkeleton";
import { DataTable } from "@/components/shared/DataTable";
import ErrorBoundary from "@/components/shared/ErrorBoundary";
import { ImageUploader } from "@/components/shared/ImageUploader";
import {
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
} from "@/components/shared/Modal";
import { NavTabItem, NavTabs } from "@/components/shared/NavTabs";
import { NoDataFound } from "@/components/shared/NoDataFound";
import { Pagination } from "@/components/shared/Pagination";
import { popup } from "@/components/shared/popup";
import { SearchInput } from "@/components/shared/SearchInput";
import { Sparkline } from "@/components/shared/Sparkline";
import { StatCard } from "@/components/shared/StatCard";
import { Badge, Button, Checkbox } from "@/components/ui";
import { Section } from "./Section";

interface DemoRow {
  id: string;
  name: string;
  team: string;
  active: boolean;
}

const teams = ["Design", "Engineering", "Support"];
const rows: DemoRow[] = Array.from({ length: 23 }, (_, i) => ({
  id: String(i + 1),
  name: `Sample row ${i + 1}`,
  team: teams[i % teams.length],
  active: i % 4 !== 0,
}));

const columns: ColumnDef<DemoRow>[] = [
  {
    id: "select",
    enableSorting: false,
    enableHiding: false,
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all rows"
        checked={table.getIsAllRowsSelected()}
        onCheckedChange={(value) => table.toggleAllRowsSelected(!!value)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Select ${row.original.name}`}
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
      />
    ),
  },
  { accessorKey: "name", header: "Name" },
  { accessorKey: "team", header: "Team" },
  {
    accessorKey: "active",
    header: "Status",
    cell: ({ row }) => (
      <Badge variant={row.original.active ? "success" : "secondary"}>
        {row.original.active ? "Active" : "Inactive"}
      </Badge>
    ),
  },
];

const bulkActions = [
  {
    label: "Delete selected",
    icon: <Trash2 className="h-4 w-4" />,
    variant: "destructive" as const,
    onClick: (selected: DemoRow[]) =>
      popup.info(`${selected.length} rows selected`),
  },
];

const rowActions = [
  {
    label: "View",
    icon: <Eye className="h-3.5 w-3.5" />,
    onClick: (row: DemoRow) => popup.info(row.name),
  },
];

const trend = [4, 7, 5, 9, 8, 12, 11, 15];

function DataTableDemo() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [loading, setLoading] = useState(false);

  const matches = rows.filter((row) =>
    row.name.toLowerCase().includes(search.toLowerCase())
  );
  const [sort] = sorting;
  const sorted = sort
    ? matches.toSorted((a, b) => {
        const key = sort.id as keyof DemoRow;
        const order = String(a[key]).localeCompare(String(b[key]), undefined, {
          numeric: true,
        });
        return sort.desc ? -order : order;
      })
    : matches;

  return (
    <DataTable
      columns={columns}
      data={sorted.slice((page - 1) * pageSize, page * pageSize)}
      pagination={{
        currentPage: page,
        totalCount: sorted.length,
        rowsPerPage: pageSize,
        setCurrentPage: setPage,
        setRowsPerPage: setPageSize,
      }}
      enableSearch
      searchValue={search}
      onSearchChange={setSearch}
      sorting={sorting}
      onSortingChange={setSorting}
      bulkActions={bulkActions}
      rowActions={rowActions}
      isLoading={loading}
      onRefetch={() => {
        setLoading(true);
        setTimeout(() => setLoading(false), 1000);
      }}
      enableExport
      enableColumnToggle
      enableDensityToggle
      tableWrapperClassName="h-96"
    />
  );
}

function ThrowOnDemand() {
  const [shouldThrow, setShouldThrow] = useState(false);
  if (shouldThrow) throw new Error("Demo error from /dev/ui");
  return (
    <Button variant="outline" onClick={() => setShouldThrow(true)}>
      Throw an error
    </Button>
  );
}

export function SharedShowcase() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");

  return (
    <div className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Teal"
          value={128}
          icon={<Users className="h-5 w-5" />}
          trend={{ value: "+12%", positive: true }}
          sparklineData={trend}
        />
        <StatCard
          title="Blue"
          value="94%"
          icon={<Activity className="h-5 w-5" />}
          trend={{ value: "-3%", positive: false }}
          sparklineData={trend.toReversed()}
          index={1}
          accent="blue"
        />
        <StatCard
          title="Amber"
          value={17}
          icon={<Bell className="h-5 w-5" />}
          sparklineData={[5]}
          index={2}
          accent="amber"
        />
        <StatCard
          title="Rose"
          value={0}
          icon={<Trash2 className="h-5 w-5" />}
          index={3}
          accent="rose"
        />
      </div>

      <Section
        title="DataTable"
        description="Search, sort, select, export, density, columns, row actions, loading and paging."
      >
        <DataTableDemo />
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="NavTabs">
          <NavTabs>
            <NavTabItem
              href="/dev/ui"
              icon={<LayoutGrid className="h-4 w-4" />}
            >
              Active
            </NavTabItem>
            <NavTabItem
              href="/"
              icon={<List className="h-4 w-4" />}
              isActive={false}
            >
              Dashboard
            </NavTabItem>
          </NavTabs>
        </Section>

        <Section title="SearchInput" description={`Value: "${search}"`}>
          <SearchInput onSearch={setSearch} placeholder="Type to search" />
        </Section>

        <Section title="Pagination">
          <Pagination
            page={page}
            totalPages={9}
            total={88}
            setCurrentPage={setPage}
          />
        </Section>

        <Section title="Sparkline">
          <div className="h-10">
            <Sparkline data={trend} />
          </div>
        </Section>

        <Section title="Modal and ConfirmDialog">
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setModalOpen(true)}>Open modal</Button>
            <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
              Open confirm dialog
            </Button>
          </div>
        </Section>

        <Section title="Popup">
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() =>
                popup.success("Saved", { description: "Your changes are live" })
              }
            >
              Success
            </Button>
            <Button variant="outline" onClick={() => popup.error("Failed")}>
              Error
            </Button>
            <Button variant="outline" onClick={() => popup.warning("Careful")}>
              Warning
            </Button>
            <Button variant="outline" onClick={() => popup.info("Heads up")}>
              Info
            </Button>
          </div>
        </Section>

        <Section title="ImageUploader">
          <ImageUploader />
        </Section>

        <Section title="ImageUploader with image and error">
          <ImageUploader
            existingUrl="/favicon.svg"
            error="Example error message"
          />
        </Section>

        <Section title="NoDataFound">
          <NoDataFound
            title="Nothing here yet"
            description="The empty state."
            ctaLabel="Go to dashboard"
            ctaTo="/"
          />
        </Section>

        <Section title="NoDataFound (search)">
          <NoDataFound
            variant="search"
            title="No matches"
            description="The search state."
            action={<Button variant="outline">Clear search</Button>}
          />
        </Section>
      </div>

      <Section
        title="ErrorBoundary"
        description="Throwing logs an error to the console on purpose."
      >
        <ErrorBoundary>
          <ThrowOnDemand />
        </ErrorBoundary>
      </Section>

      <Section title="DashboardSkeleton">
        <DashboardSkeleton />
      </Section>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this item?"
        description="This is a demo. Nothing is deleted."
        variant="destructive"
        onConfirm={() => setConfirmOpen(false)}
      />

      <Modal open={modalOpen} onOpenChange={setModalOpen}>
        <ModalContent>
          <ModalHeader title="Modal title" description="Modal description" />
          <ModalBody>Scrollable body content.</ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Close
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}
