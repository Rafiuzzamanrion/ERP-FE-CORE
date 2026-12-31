"use client";

import {
  LuCircleAlert,
  LuCircleCheck,
  LuInfo,
  LuTriangleAlert,
} from "react-icons/lu";

import { ListError } from "@/components/shared/data-table/list-error";
import { DeltaChip } from "@/components/shared/delta-chip";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorBoundary } from "@/components/shared/error-boundary";
import { ErrorState } from "@/components/shared/error-state";
import { FormAlert } from "@/components/shared/form/form-alert";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { FadeIn } from "@/components/shared/motion/fade-in";
import { ProgressSteps } from "@/components/shared/progress-steps";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/lib/toast";

import { Demo, Group, Pair, State } from "./parts";

const alerts = [
  ["success", LuCircleCheck, "Saved"],
  ["info", LuInfo, "A new version is ready"],
  ["warning", LuTriangleAlert, "The trial ends in 3 days"],
  ["destructive", LuCircleAlert, "The payment failed"],
] as const;

export function Feedback() {
  return (
    <Group id="feedback" title="Feedback">
      <Pair>
        <Demo name="ui/badge, shared/status-badge, shared/delta-chip">
          <StatusBadge tone="success">Active</StatusBadge>
          <StatusBadge tone="warning">Past due</StatusBadge>
          <StatusBadge tone="destructive">Suspended</StatusBadge>
          <StatusBadge tone="info">Trial</StatusBadge>
          <StatusBadge tone="neutral">Draft</StatusBadge>
          <Badge>Default</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="outline">Outline</Badge>
          <DeltaChip label="+3.2%" direction="up" />
          <DeltaChip label="+4.0%" direction="up" good="down" />
          <DeltaChip label="0.0%" direction="flat" />
        </Demo>
        <Demo name="ui/progress, shared/progress-steps" className="flex-col">
          <Progress value={60} aria-label="Progress" />
          <ProgressSteps
            label="New employee"
            current={1}
            steps={[
              { label: "Offer", detail: "Accepted" },
              { label: "Papers", detail: "1 missing" },
              { label: "First day" },
            ]}
          />
          <ProgressSteps
            orientation="vertical"
            label="Approval, refused"
            current={1}
            steps={[
              {
                label: "Line manager",
                detail: "Anybody of them",
                content: (
                  <p className="text-xs text-muted-foreground">
                    Lina approved it on 2 Dec 2026
                  </p>
                ),
              },
              { label: "HR manager", state: "failed" },
              { label: "Director", state: "skipped" },
            ]}
          />
        </Demo>
        <Demo name="ui/alert, shared/form/form-alert">
          {alerts.map(([variant, Icon, title]) => (
            <Alert key={variant} variant={variant}>
              <Icon aria-hidden />
              <AlertTitle>{title}</AlertTitle>
              <AlertDescription>One line that says more.</AlertDescription>
            </Alert>
          ))}
          <FormAlert message="An error that belongs to no field." />
        </Demo>
        <Demo name="lib/toast">
          <Button variant="outline" onClick={() => toast.success("Saved")}>
            Success toast
          </Button>
          <Button variant="outline" onClick={() => toast.error("Not saved")}>
            Error toast
          </Button>
          <Button variant="outline" onClick={() => toast.info("Refreshed")}>
            Info toast
          </Button>
        </Demo>
      </Pair>
      <Pair>
        <EmptyState
          title="No invoices yet"
          description="Create your first invoice to see it here."
          action={<Button>Create invoice</Button>}
        />
        <ErrorState onRetry={() => toast.info("Trying again")} />
      </Pair>
      <Pair>
        <Demo name="shared/data-table/list-error, a filter that is refused">
          <ListError
            error={{ status: 422, data: { code: "VALIDATION_ERROR" } }}
            onClear={() => toast.info("Filters cleared")}
            onRetry={() => toast.info("Trying again")}
          />
        </Demo>
      </Pair>
      <Pair>
        <Demo name="ui/skeleton, shared/loading-skeleton" className="flex-col">
          <State name="Skeleton">
            <Skeleton className="h-9 w-48" />
          </State>
          <State name="List" className="w-full">
            <LoadingSkeleton count={2} />
          </State>
          <State name="List, on the page" className="w-full">
            <div className="rounded-xl bg-background p-4">
              <LoadingSkeleton count={2} surface="page" />
            </div>
          </State>
          <State name="Form" className="w-full">
            <LoadingSkeleton variant="form" count={2} />
          </State>
        </Demo>
        <Demo
          name="shared/motion/fade-in, shared/error-boundary"
          className="flex-col"
        >
          <FadeIn>Appears in 200 ms, and at once with reduced motion.</FadeIn>
          <ErrorBoundary>
            ErrorBoundary shows its content, or an ErrorState when that breaks.
          </ErrorBoundary>
        </Demo>
      </Pair>
      <State name="LoadingSkeleton, cards">
        <LoadingSkeleton variant="cards" />
      </State>
      <State name="LoadingSkeleton, page">
        <LoadingSkeleton variant="page" />
      </State>
    </Group>
  );
}
