"use client";

import { useState } from "react";
import { LuBell, LuDownload, LuPlus, LuTrash2 } from "react-icons/lu";

import { CopyButton } from "@/components/shared/copy-button";
import { IconButton } from "@/components/shared/icon-button";
import { LoadingButton } from "@/components/shared/loading-button";
import { SegmentedControl } from "@/components/shared/segmented-control";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { Demo, FOCUSED, Group, HOVERED, Pair, State } from "./parts";

const variants = [
  ["default", "Primary", "bg-primary-hover"],
  ["secondary", "Secondary", "bg-secondary/80"],
  ["outline", "Outline", HOVERED],
  ["ghost", "Ghost", HOVERED],
  ["destructive", "Destructive", "bg-destructive/90"],
  ["link", "Link", "underline"],
] as const;

const views = [
  { value: "list", label: "List" },
  { value: "board", label: "Board" },
  { value: "map", label: "Map", unavailable: "Not in your plan" },
];

export function Actions() {
  const [view, setView] = useState("list");
  return (
    <Group id="actions" title="Actions">
      <Demo name="ui/button" className="flex-col">
        {variants.map(([variant, label, hovered]) => (
          <div key={variant} className="flex flex-wrap gap-4">
            <State name="Rest">
              <Button variant={variant}>{label}</Button>
            </State>
            <State name="Hover">
              <Button variant={variant} className={hovered}>
                {label}
              </Button>
            </State>
            <State name="Focus">
              <Button variant={variant} className={FOCUSED}>
                {label}
              </Button>
            </State>
            <State name="Disabled">
              <Button variant={variant} disabled>
                {label}
              </Button>
            </State>
          </div>
        ))}
        <div className="flex flex-wrap items-end gap-4">
          <State name="Small, 32">
            <Button size="sm">Small</Button>
          </State>
          <State name="Default, 36">
            <Button>
              <LuPlus aria-hidden />
              With icon
            </Button>
          </State>
          <State name="Large, 40">
            <Button size="lg">Large</Button>
          </State>
        </div>
      </Demo>
      <Pair>
        <Demo name="shared/loading-button">
          <State name="Rest">
            <LoadingButton>Save</LoadingButton>
          </State>
          <State name="Loading">
            <LoadingButton isLoading>Save</LoadingButton>
          </State>
          <State name="Rest, icon">
            <LoadingButton variant="outline">
              <LuDownload aria-hidden />
              Export
            </LoadingButton>
          </State>
          <State name="Loading, icon">
            <LoadingButton variant="outline" isLoading>
              <LuDownload aria-hidden />
              Export
            </LoadingButton>
          </State>
          <State name="Loading, small">
            <LoadingButton size="sm" isLoading>
              Save
            </LoadingButton>
          </State>
        </Demo>
        <Demo name="shared/icon-button, shared/copy-button">
          <State name="Rest">
            <IconButton label="Delete">
              <LuTrash2 />
            </IconButton>
          </State>
          <State name="Hover">
            <IconButton label="Delete, hovered" className={HOVERED}>
              <LuTrash2 />
            </IconButton>
          </State>
          <State name="Focus">
            <IconButton label="Delete, focused" className={FOCUSED}>
              <LuTrash2 />
            </IconButton>
          </State>
          <State name="Something new">
            <IconButton label="Notifications, 2 new" variant="outline" hasDot>
              <LuBell />
            </IconButton>
          </State>
          <State name="Disabled">
            <IconButton label="Delete, off" disabled>
              <LuTrash2 />
            </IconButton>
          </State>
          <State name="Copy">
            <CopyButton value="INV-2026-0042" />
          </State>
        </Demo>
        <Demo name="shared/segmented-control">
          <State name="One chosen, one not in the plan">
            <SegmentedControl
              label="View"
              value={view}
              onChange={setView}
              options={views}
            />
          </State>
          <State name="Nothing chosen">
            <SegmentedControl
              label="View, none"
              value={null}
              onChange={setView}
              options={views}
            />
          </State>
        </Demo>
        <Demo name="ui/toggle, ui/toggle-group">
          <State name="Off">
            <Toggle>Bold</Toggle>
          </State>
          <State name="On">
            <Toggle defaultPressed>Bold</Toggle>
          </State>
          <State name="Outline">
            <Toggle variant="outline">Bold</Toggle>
          </State>
          <State name="Focus">
            <Toggle className={FOCUSED}>Bold</Toggle>
          </State>
          <State name="Disabled">
            <Toggle disabled>Bold</Toggle>
          </State>
          <State name="Group">
            <ToggleGroup type="multiple" variant="outline" defaultValue={["b"]}>
              <ToggleGroupItem value="b">Bold</ToggleGroupItem>
              <ToggleGroupItem value="i">Italic</ToggleGroupItem>
            </ToggleGroup>
          </State>
        </Demo>
      </Pair>
    </Group>
  );
}
