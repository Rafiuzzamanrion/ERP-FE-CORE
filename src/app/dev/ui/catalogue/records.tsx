"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";

import {
  EmployeePicker,
  type PickablePerson,
} from "@/components/shared/employee-picker";
import { FormFile } from "@/components/shared/form/form-file";
import { MaskedValue } from "@/components/shared/masked-value";
import { OrgTree } from "@/components/shared/org-tree";
import { RowMenu } from "@/components/shared/row-menu";
import { SimpleTable } from "@/components/shared/simple-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Timeline } from "@/components/shared/timeline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";

import { Demo, Group, Pair, State } from "./parts";

const people: PickablePerson[] = [
  { id: "1", name: "Fatema Akter", detail: "EMP-0001" },
  { id: "2", name: "Kamal Hossain", detail: "EMP-0002" },
  { id: "3", name: "Sadia Karim", detail: "EMP-0003" },
];

const tree = [
  { id: "1", parentId: null, name: "Fatema Akter", detail: "Director" },
  { id: "2", parentId: "1", name: "Kamal Hossain", detail: "Head of sales" },
  { id: "3", parentId: "2", name: "Sadia Karim", detail: "Sales officer" },
  { id: "4", parentId: "1", name: "Rafi Uddin", detail: "Head of finance" },
];

const types = [
  { id: "1", name: "Passport", days: "30, 7, 0", isArchived: false },
  { id: "2", name: "Contract", days: "30", isArchived: false },
  { id: "3", name: "Old card", days: "–", isArchived: true },
];

const actions = [
  { label: "Edit", onSelect: () => toast.info("Edit") },
  {
    label: "Archive",
    onSelect: () => toast.info("Archive"),
    isDestructive: true,
  },
];

const nothing = () => undefined;

function Picker(
  props: Partial<React.ComponentProps<typeof EmployeePicker>> & {
    start?: PickablePerson;
  }
) {
  const { start = null, ...rest } = props;
  const [person, setPerson] = useState<PickablePerson | null>(start);
  return (
    <EmployeePicker
      aria-label="Manager"
      className="w-60"
      searchLabel="Search employees"
      people={people}
      onSearch={nothing}
      value={person}
      onChange={setPerson}
      {...rest}
    />
  );
}

export function Records() {
  const { control } = useForm<{ file: File | null; off: File | null }>({
    defaultValues: { file: null, off: null },
  });
  return (
    <Group
      id="records"
      title="People and records"
      description="Who reports to whom, what happened when, and numbers that are not for everybody."
    >
      <Pair>
        <Demo name="shared/timeline" className="block">
          <Timeline
            label="Job history"
            items={[
              {
                id: "3",
                state: "planned",
                title: "Senior officer · Export",
                when: "From 1 Feb 2027",
                actions: (
                  <Button variant="outline" size="sm">
                    Cancel change
                  </Button>
                ),
              },
              {
                id: "2",
                state: "current",
                title: "Officer · Export",
                when: "Since 1 Jan 2026",
                children: <Badge variant="outline">Correction</Badge>,
              },
              {
                id: "1",
                state: "past",
                title: "Trainee · Sales",
                when: "1 Jan 2025 to 31 Dec 2025",
              },
            ]}
          />
        </Demo>
        <Demo name="shared/org-tree" className="block">
          <OrgTree
            label="Org chart"
            nodes={tree}
            searchLabel="Search by name"
            renderActions={(node) => (
              <RowMenu
                row={node}
                actions={actions}
                label={`Actions for ${node.name}`}
              />
            )}
          />
        </Demo>
        <Demo name="shared/employee-picker">
          <State name="Empty">
            <Picker />
          </State>
          <State name="Chosen, optional">
            <Picker start={people[1]} isOptional />
          </State>
          <State name="Invalid">
            <Picker aria-invalid />
          </State>
          <State name="Disabled">
            <Picker start={people[0]} disabled />
          </State>
        </Demo>
        <Demo name="shared/masked-value">
          <State name="May be shown">
            <MaskedValue
              label="NID"
              value="•••• 1234"
              onReveal={async () => "0000001234"}
            />
          </State>
          <State name="May be cleared">
            <MaskedValue
              label="NID"
              value="•••• 1234"
              onReveal={async () => "0000001234"}
              onClear={() => toast.info("Asks first")}
            />
          </State>
          <State name="Not for this person">
            <MaskedValue label="NID" value="•••• 1234" />
          </State>
          <State name="Nothing saved">
            <MaskedValue label="NID" value={null} />
          </State>
        </Demo>
        <Demo name="shared/form/form-file" className="block space-y-4">
          <FormFile
            control={control}
            name="file"
            label="File"
            types="PDF or JPEG"
            maxSizeMb={10}
            required
          />
          <FormFile
            control={control}
            name="off"
            label="File, disabled"
            types="PDF or JPEG"
            disabled
          />
        </Demo>
        <Demo name="shared/simple-table, shared/row-menu" className="block">
          <SimpleTable
            label="Document types"
            heads={["Name", "Reminders"]}
            rows={types}
            cells={(row) => [
              <span key="name" className="flex items-center gap-2 font-medium">
                {row.name}
                {row.isArchived ? (
                  <StatusBadge tone="neutral">Archived</StatusBadge>
                ) : null}
              </span>,
              row.days,
            ]}
            actions={actions}
            menuLabel={(row) => `Actions for ${row.name}`}
          />
        </Demo>
      </Pair>
    </Group>
  );
}
