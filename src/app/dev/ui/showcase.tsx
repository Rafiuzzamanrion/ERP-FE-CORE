"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import {
  LuBell,
  LuCircleAlert,
  LuPlus,
  LuTrash2,
  LuUserPlus,
} from "react-icons/lu";
import { z } from "zod";

import { ThemeToggle } from "@/components/layout/theme-toggle";
import {
  AvatarWithName,
  PictureAvatar,
} from "@/components/shared/avatar-with-name";
import { ChartCard } from "@/components/shared/chart-card";
import {
  ChecklistCard,
  type ChecklistItem,
} from "@/components/shared/checklist-card";
import { SeriesMark } from "@/components/shared/chart/series-mark";
import { Code } from "@/components/shared/code";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { CopyButton } from "@/components/shared/copy-button";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table/data-table";
import { useTableParams } from "@/components/shared/data-table/use-table-params";
import { DatePicker } from "@/components/shared/date-picker";
import { DateTime } from "@/components/shared/date-time";
import { DeltaChip } from "@/components/shared/delta-chip";
import { DetailsList } from "@/components/shared/details-list";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { FilterBar } from "@/components/shared/filter-bar";
import { FormAlert } from "@/components/shared/form/form-alert";
import { FormCheckbox } from "@/components/shared/form/form-checkbox";
import { FormCheckboxGroup } from "@/components/shared/form/form-checkbox-group";
import { FormCode } from "@/components/shared/form/form-code";
import { FormCombobox } from "@/components/shared/form/form-combobox";
import { FormDatePicker } from "@/components/shared/form/form-date-picker";
import { FormInput } from "@/components/shared/form/form-input";
import { FormModal } from "@/components/shared/form/form-modal";
import { FormPhone } from "@/components/shared/form/form-phone";
import { FormSelect } from "@/components/shared/form/form-select";
import { FormSwitch } from "@/components/shared/form/form-switch";
import { FormTextarea } from "@/components/shared/form/form-textarea";
import { FormTimezone } from "@/components/shared/form/form-timezone";
import { IconButton } from "@/components/shared/icon-button";
import { LoadingButton } from "@/components/shared/loading-button";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { Modal } from "@/components/shared/modal";
import { Money } from "@/components/shared/money";
import { FadeIn } from "@/components/shared/motion/fade-in";
import { NavTabs } from "@/components/shared/nav-tabs";
import { PageHeader } from "@/components/shared/page-header";
import { ProgressSteps } from "@/components/shared/progress-steps";
import { SearchInput } from "@/components/shared/search-input";
import { SectionCard } from "@/components/shared/section-card";
import { SectionHeader } from "@/components/shared/section-header";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { TableFrame } from "@/components/shared/table-frame";
import { FileDropzone } from "@/components/shared/upload/file-dropzone";
import { ImageUpload } from "@/components/shared/upload/image-upload";
import { useConfirm } from "@/components/shared/use-confirm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import { formatMoney } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

/* This page is a tool for developers, so its text is not in the messages. */

const tokens = [
  ["bg-background text-foreground", "background"],
  ["bg-card text-card-foreground", "card"],
  ["bg-primary text-primary-foreground", "primary"],
  ["bg-secondary text-secondary-foreground", "secondary"],
  ["bg-muted text-muted-foreground", "muted"],
  ["bg-accent text-accent-foreground", "accent"],
  ["bg-destructive text-destructive-foreground", "destructive"],
  ["bg-success text-success-foreground", "success"],
  ["bg-warning text-warning-foreground", "warning"],
  ["bg-info text-info-foreground", "info"],
  ["bg-brand text-brand-foreground", "brand"],
  ["bg-brand-soft text-brand-soft-foreground", "brand-soft"],
  ["bg-success-soft text-success", "success-soft"],
  ["bg-warning-soft text-warning", "warning-soft"],
  ["bg-info-soft text-info", "info-soft"],
  ["bg-destructive-soft text-destructive", "destructive-soft"],
  ["bg-badge-1 text-badge-1-foreground", "badge-1"],
  ["bg-badge-2 text-badge-2-foreground", "badge-2"],
  ["bg-badge-3 text-badge-3-foreground", "badge-3"],
  ["bg-badge-4 text-badge-4-foreground", "badge-4"],
  ["bg-badge-5 text-badge-5-foreground", "badge-5"],
  ["bg-badge-6 text-badge-6-foreground", "badge-6"],
] as const;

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

/** Does in the browser what the API does for a real table. */
function TableDemo() {
  const params = useTableParams();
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

const formSchema = z.object({
  name: z.string().min(1, { error: "Fill this in" }),
  password: z.string().min(10, { error: "Use at least 10 characters" }),
  department: z.string().min(1, { error: "Choose one" }),
  phone: z.string(),
  joined: z.string().min(1, { error: "Pick a date" }),
  code: z.string(),
  about: z.string(),
  terms: z.boolean().refine((value) => value, { error: "Accept to continue" }),
  alerts: z.boolean(),
});

function FormDemo() {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      password: "",
      department: "",
      phone: "",
      joined: "",
      code: "",
      about: "",
      terms: false,
      alerts: true,
    },
  });
  return (
    <form
      onSubmit={handleSubmit(() => toast.success("Saved"))}
      noValidate
      aria-label="Example form"
    >
      <FieldGroup className="grid gap-5 sm:grid-cols-2">
        <FormInput control={control} name="name" label="Name" required />
        <FormInput
          control={control}
          name="password"
          type="password"
          label="Password"
          hint="At least 10 characters"
          autoComplete="new-password"
          required
        />
        <FormSelect
          control={control}
          name="department"
          label="Department"
          placeholder="Choose a department"
          options={[
            { value: "hr", label: "Human resources" },
            { value: "sales", label: "Sales" },
          ]}
          required
        />
        <FormPhone control={control} name="phone" label="Phone number" />
        <FormDatePicker
          control={control}
          name="joined"
          label="Joining date"
          required
        />
        <FormInput control={control} name="about" label="Disabled" disabled />
        <FormTextarea
          control={control}
          name="about"
          label="About"
          className="sm:col-span-2"
        />
        <FormCheckbox
          control={control}
          name="terms"
          label="I accept the terms"
          required
        />
        <FormSwitch
          control={control}
          name="alerts"
          label="Email alerts"
          hint="At most one a day"
        />
        <Button type="submit" className="justify-self-start">
          Save
        </Button>
      </FieldGroup>
    </form>
  );
}

function CodeDemo() {
  const { control } = useForm({ defaultValues: { code: "" } });
  return <FormCode control={control} name="code" label="6-digit code" />;
}

const modules = [
  { value: "hrm", label: "Human resources", hint: "Staff and leave" },
  { value: "crm", label: "Customer relations" },
  { value: "pos", label: "Point of sale", disabled: true },
];

function SettingsDemo() {
  const [day, setDay] = useState("2026-12-22");
  const [isEditing, setIsEditing] = useState(false);
  const { ask, dialog } = useConfirm();
  const { control, handleSubmit } = useForm({
    defaultValues: { module: "hrm", timezone: "Asia/Dhaka", modules: ["hrm"] },
  });
  const pretend = async () => {
    toast.success("Saved");
    return true;
  };
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <SectionCard title="Company" description="A card of a settings page">
        <ImageUpload
          label="Upload a logo"
          preview={<PictureAvatar name="Dev Company" imageUrl={null} />}
          hasImage
          onSave={pretend}
          onRemove={pretend}
        />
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
      <SectionCard
        title="Choices"
        actions={
          <Button size="sm" onClick={() => setIsEditing(true)}>
            Open form
          </Button>
        }
      >
        <FieldGroup className="gap-5">
          <FormCombobox
            control={control}
            name="module"
            label="Combobox"
            options={modules}
          />
          <FormTimezone control={control} name="timezone" label="Time zone" />
          <FormCheckboxGroup
            control={control}
            name="modules"
            label="Modules"
            options={modules}
          />
        </FieldGroup>
        <div className="flex flex-wrap gap-3">
          <DatePicker aria-label="A day" value={day} onChange={setDay} />
          <Button
            variant="outline"
            onClick={() =>
              ask({
                title: "End this session?",
                description: "The device has to sign in again.",
                confirmLabel: "End",
                run: pretend,
              })
            }
          >
            Ask first
          </Button>
        </div>
      </SectionCard>
      {isEditing ? (
        <FormModal
          title="A form in a dialog"
          submitLabel="Save"
          isLoading={false}
          alert={null}
          onClose={() => setIsEditing(false)}
          onSubmit={handleSubmit(() => setIsEditing(false))}
        >
          <FormCheckboxGroup
            control={control}
            name="modules"
            label="Modules"
            options={modules}
          />
        </FormModal>
      ) : null}
      {dialog}
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <SectionHeader title={title} description={description} />
      {children}
    </section>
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

function ProcessDemo() {
  const [view, setView] = useState("list");
  const [items, setItems] = useState(tasks);
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      <Card>
        <CardContent className="space-y-6">
          <ProgressSteps
            label="New employee"
            current={1}
            steps={[
              { label: "Offer", detail: "Accepted" },
              { label: "Papers", detail: "1 missing" },
              { label: "First day" },
            ]}
          />
          <SegmentedControl
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "list", label: "List" },
              { value: "board", label: "Board" },
              {
                value: "map",
                label: "Map",
                unavailable: "Not in your plan",
              },
            ]}
          />
        </CardContent>
      </Card>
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
    </div>
  );
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map(
  (month, index) => ({
    month,
    sales: 4_200_000 + index * 610_000,
    costs: 3_100_000 + (index % 3) * 420_000,
  })
);

export function Showcase() {
  const [search, setSearch] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <main className="mx-auto max-w-6xl space-y-12 p-4 sm:p-8">
      <PageHeader
        title="UI kit"
        description="Every shared component. Switch the theme to see both."
        actions={<ThemeToggle />}
      />

      <Section title="Colours" description="Tokens from globals.css.">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {tokens.map(([classes, name]) => (
            <div
              key={name}
              className={cn("rounded-lg border p-4 text-sm", classes)}
            >
              {name}
            </div>
          ))}
        </div>
        <p className="text-muted-foreground">
          A whole page:{" "}
          <Button variant="link" className="h-auto p-0" asChild>
            <Link href="/dev/ui/reference">the reference screen</Link>
          </Button>
        </p>
      </Section>

      <Section title="Type">
        <Card>
          <CardContent className="space-y-3">
            <p className="text-[28px] leading-none font-semibold tracking-tight tabular-nums">
              Figure ৳1,284
            </p>
            <p className="text-3xl font-bold tracking-tight">Page title</p>
            <p className="text-sm font-semibold">Section title</p>
            <p>Body text</p>
            <p className="text-sm text-muted-foreground">Supporting text</p>
          </CardContent>
        </Card>
      </Section>

      <Section title="Buttons and badges">
        <div className="flex flex-wrap items-center gap-3">
          <Button>
            <LuPlus aria-hidden />
            Primary
          </Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button disabled>Disabled</Button>
          <LoadingButton isLoading>Saving</LoadingButton>
          <IconButton label="Delete">
            <LuTrash2 />
          </IconButton>
          <IconButton label="Notifications, 2 new" variant="outline" hasDot>
            <LuBell />
          </IconButton>
          <Button variant="link">Link</Button>
          <CopyButton value="INV-2026-0042" />
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge tone="success">Active</StatusBadge>
          <StatusBadge tone="warning">Past due</StatusBadge>
          <StatusBadge tone="destructive">Suspended</StatusBadge>
          <StatusBadge tone="info">Trial</StatusBadge>
          <StatusBadge tone="neutral">Draft</StatusBadge>
          <Badge variant="outline">Outline</Badge>
          <DeltaChip label="+3.2%" direction="up" />
          <DeltaChip label="+4.0%" direction="up" good="down" />
          <DeltaChip label="0.0%" direction="flat" />
        </div>
      </Section>

      <Section title="Figures">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            <StatCard
              key="people"
              label="People"
              value="1,284"
              delta={{ label: "+12%", direction: "up" }}
              history={[12, 14, 13, 17, 16, 21, 24]}
              footnote="vs last month"
            />,
            <StatCard
              key="payroll"
              label="Payroll"
              value={<Money isWhole amount={1_845_000_00} />}
              delta={{ label: "+4%", direction: "up", good: "down" }}
              history={[30, 31, 31, 33, 32, 34, 36]}
              footnote="vs last month"
            />,
            <StatCard key="open" label="Open tasks" value="37" />,
          ].map((card, index) => (
            <FadeIn key={card.key} index={index}>
              {card}
            </FadeIn>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <ChartCard
            title="Sales and costs"
            description="First half of 2026"
            data={months}
            category={{ key: "month", label: "Month" }}
            series={[
              { key: "sales", label: "Sales" },
              { key: "costs", label: "Costs" },
            ]}
            formatValue={(value) => formatMoney(value)}
          />
          <ChartCard
            title="Sales"
            type="line"
            data={months}
            category={{ key: "month", label: "Month" }}
            series={[{ key: "sales", label: "Sales" }]}
            formatValue={(value) => formatMoney(value)}
          />
          <ChartCard
            title="Sales as an area"
            type="area"
            data={months}
            category={{ key: "month", label: "Month" }}
            series={[{ key: "sales", label: "Sales" }]}
            headline={{ value: "৳72,500", label: "in June" }}
            formatValue={(value) => formatMoney(value, "BDT", 0)}
          />
          <ChartCard
            title="People by team"
            type="donut"
            center={{ label: "People", value: "100" }}
            data={[
              { key: "sales", label: "Sales", value: 48 },
              { key: "finance", label: "Finance", value: 32 },
              { key: "people", label: "People", value: 20 },
            ]}
          />
        </div>
      </Section>

      <Section title="Steps, choices and checklists">
        <ProcessDemo />
      </Section>

      <Section
        title="Table"
        description="Paging, sorting and filters live in the address."
      >
        <TableDemo />
        <TableFrame className="p-5 text-muted-foreground">
          The box around a table that is not a DataTable.
        </TableFrame>
      </Section>

      <Section title="Form" description="Save it empty to see the errors.">
        <Card>
          <CardContent className="space-y-6">
            <FormAlert message="An error that belongs to no field." />
            <FormDemo />
            <CodeDemo />
            <FileDropzone
              label="Upload a photo"
              value={file}
              onChange={setFile}
            />
          </CardContent>
        </Card>
      </Section>

      <Section title="Settings pages">
        <SettingsDemo />
      </Section>

      <Section title="Navigation and search">
        <NavTabs
          label="Example tabs"
          tabs={[
            { href: "/dev/ui", label: "Overview" },
            { href: "/login", label: "Login" },
            { href: "/register", label: "Register" },
          ]}
        />
        <SearchInput value={search} onSearch={setSearch} className="max-w-sm" />
      </Section>

      <Section title="Dialogs and toasts">
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => setIsModalOpen(true)}>
            Open modal
          </Button>
          <Button variant="outline" onClick={() => setIsConfirmOpen(true)}>
            Open confirmation
          </Button>
          <Button variant="outline" onClick={() => toast.success("Saved")}>
            Success toast
          </Button>
          <Button variant="outline" onClick={() => toast.error("Not saved")}>
            Error toast
          </Button>
        </div>
        <Modal
          open={isModalOpen}
          onOpenChange={setIsModalOpen}
          title="Edit profile"
          description="Changes are visible to your company."
          footer={<Button onClick={() => setIsModalOpen(false)}>Done</Button>}
        >
          <p>Any content goes here.</p>
        </Modal>
        <ConfirmDialog
          open={isConfirmOpen}
          onOpenChange={setIsConfirmOpen}
          title="Remove this person?"
          description="They lose access at once."
          confirmLabel="Remove"
          isDestructive
          onConfirm={() => setIsConfirmOpen(false)}
        />
      </Section>

      <Section title="States">
        <div className="grid gap-4 lg:grid-cols-2">
          <EmptyState
            title="No invoices yet"
            description="Create your first invoice to see it here."
            action={<Button>Create invoice</Button>}
          />
          <Card>
            <ErrorState onRetry={() => toast.info("Trying again")} />
          </Card>
          <Card>
            <CardContent>
              <LoadingSkeleton />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3">
              <AvatarWithName name="Fatema Akter" detail="fatema@example.com" />
              <p>
                <DateTime value="2026-12-22T09:30:00Z" />
              </p>
              <p>
                <Money amount={12_345_678_90} />
              </p>
              <AvatarWithName variant="self" name="Sadia Karim" detail="You" />
            </CardContent>
          </Card>
        </div>
      </Section>
    </main>
  );
}
