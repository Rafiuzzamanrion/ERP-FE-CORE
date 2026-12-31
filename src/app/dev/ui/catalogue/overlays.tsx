"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { LuInfo } from "react-icons/lu";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FormInput } from "@/components/shared/form/form-input";
import { FormModal } from "@/components/shared/form/form-modal";
import { SchemaModal } from "@/components/shared/form/schema-modal";
import { IconButton } from "@/components/shared/icon-button";
import { Modal } from "@/components/shared/modal";
import { useConfirm } from "@/components/shared/use-confirm";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { toast } from "@/lib/toast";

import { Demo, Group, Pair } from "./parts";

const sides = ["right", "left", "top", "bottom"] as const;

function FormModalDemo({ onClose }: { onClose: () => void }) {
  const { control, handleSubmit } = useForm({ defaultValues: { name: "" } });
  return (
    <FormModal
      title="A form in a dialog"
      description="Tab through it to see the focus ring."
      submitLabel="Save"
      isLoading={false}
      alert="The server did not answer."
      onClose={onClose}
      onSubmit={handleSubmit(onClose)}
    >
      <FormInput control={control} name="name" label="Name" />
    </FormModal>
  );
}

const schema = z.object({
  name: z.string().trim().min(1, { error: "Fill this in" }),
});

function SchemaModalDemo({ onClose }: { onClose: () => void }) {
  return (
    <SchemaModal
      title="A form with rules"
      description="Its schema checks it. It says when it worked, and closes."
      schema={schema}
      values={{ name: "" }}
      save={async () => ({})}
      isLoading={false}
      saved={({ name }) => `${name} saved`}
      onClose={onClose}
    >
      {(control) => <FormInput control={control} name="name" label="Name" />}
    </SchemaModal>
  );
}

export function Overlays() {
  const [open, setOpen] = useState<
    "modal" | "form" | "schema" | "confirm" | null
  >(null);
  const [isWide, setIsWide] = useState(true);
  const [density, setDensity] = useState("cosy");
  const { ask, dialog } = useConfirm();
  const close = () => setOpen(null);
  return (
    <Group
      id="overlays"
      title="Overlays"
      description="Open one to see it. The screenshot tests open all of them."
    >
      <Pair>
        <Demo name="ui/dialog, ui/alert-dialog, shared/modal, shared/form/form-modal, shared/form/schema-modal, shared/confirm-dialog, shared/use-confirm">
          <Button variant="outline" onClick={() => setOpen("modal")}>
            Open modal
          </Button>
          <Button variant="outline" onClick={() => setOpen("form")}>
            Open form
          </Button>
          <Button variant="outline" onClick={() => setOpen("schema")}>
            Open form with rules
          </Button>
          <Button variant="outline" onClick={() => setOpen("confirm")}>
            Open confirmation
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              ask({
                title: "End this session?",
                description: "The device has to sign in again.",
                confirmLabel: "End",
                run: async () => toast.success("Ended"),
              })
            }
          >
            Ask first
          </Button>
        </Demo>
        <Demo name="ui/sheet">
          {sides.map((side) => (
            <Sheet key={side}>
              <SheetTrigger asChild>
                <Button variant="outline">Sheet, {side}</Button>
              </SheetTrigger>
              <SheetContent side={side}>
                <SheetHeader>
                  <SheetTitle>Details</SheetTitle>
                  <SheetDescription>
                    Round on the side that faces the page.
                  </SheetDescription>
                </SheetHeader>
              </SheetContent>
            </Sheet>
          ))}
        </Demo>
        <Demo name="ui/dropdown-menu, ui/popover, ui/tooltip">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Open menu</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel>Table</DropdownMenuLabel>
              <DropdownMenuItem>
                Export <DropdownMenuShortcut>Ctrl E</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem disabled>Print</DropdownMenuItem>
              <DropdownMenuCheckboxItem
                checked={isWide}
                onCheckedChange={setIsWide}
              >
                Wide columns
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={density}
                onValueChange={setDensity}
              >
                <DropdownMenuRadioItem value="cosy">Cosy</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="tight">
                  Tight
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">Remove</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">Open popover</Button>
            </PopoverTrigger>
            <PopoverContent align="start" aria-label="Example">
              Any content goes here.
            </PopoverContent>
          </Popover>
          <IconButton label="A tooltip, after 300 ms" variant="outline">
            <LuInfo />
          </IconButton>
        </Demo>
        <Demo name="ui/command">
          <Command className="border shadow-popover">
            <CommandInput placeholder="Search…" />
            <CommandList aria-label="Commands">
              <CommandGroup heading="Pages">
                <CommandItem>Users, hovered</CommandItem>
                <CommandItem data-checked>Roles, current</CommandItem>
                <CommandItem disabled>Payroll, disabled</CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </Demo>
      </Pair>
      <Modal
        open={open === "modal"}
        onOpenChange={close}
        title="Edit profile"
        description="Changes are visible to your company."
        footer={<Button onClick={close}>Done</Button>}
      >
        <p>Any content goes here.</p>
      </Modal>
      {open === "schema" ? <SchemaModalDemo onClose={close} /> : null}
      {open === "form" ? <FormModalDemo onClose={close} /> : null}
      <ConfirmDialog
        open={open === "confirm"}
        onOpenChange={close}
        title="Remove this person?"
        description="They lose access at once."
        confirmLabel="Remove"
        isDestructive
        onConfirm={close}
      />
      {dialog}
    </Group>
  );
}
