import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { Demo, Group, Pair, State } from "./parts";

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

const corners = [
  ["rounded-xl", "Card, 22"],
  ["rounded-lg", "Menu, 14"],
  ["rounded-md", "Control, 12"],
  ["rounded-sm", "Inside a control, 9"],
  ["rounded-xs", "Tick, 6"],
] as const;

const shadows = [
  ["shadow-card", "card"],
  ["shadow-popover", "popover"],
  ["shadow-dialog", "dialog"],
  ["shadow-primary", "primary"],
] as const;

export function Foundations() {
  return (
    <Group
      id="foundations"
      title="Foundations"
      description="Tokens from globals.css."
    >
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
      <Pair>
        <Demo name="Corners">
          {corners.map(([corner, name]) => (
            <State key={corner} name={name}>
              <div className={cn("size-16 border border-input", corner)} />
            </State>
          ))}
        </Demo>
        <Demo name="Shadows">
          {shadows.map(([shadow, name]) => (
            <State key={shadow} name={name}>
              <div className={cn("size-16 rounded-md bg-popover", shadow)} />
            </State>
          ))}
        </Demo>
      </Pair>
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
    </Group>
  );
}
