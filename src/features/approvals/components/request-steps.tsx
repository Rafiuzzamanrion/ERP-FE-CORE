"use client";

import { useTranslations } from "next-intl";

import { DateTime } from "@/components/shared/date-time";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ProgressSteps } from "@/components/shared/progress-steps";

import { useGetRequestQuery } from "../approvals.api";
import type { Decision, RequestStep } from "../types/approvals.types";

function useStepName() {
  const t = useTranslations("approvals.step");
  return ({ approver_kind, line_level, role_name, decisions }: RequestStep) => {
    if (approver_kind === "line_manager" && (line_level ?? 1) > 1) {
      return t("line_manager_level", { level: line_level ?? 1 });
    }
    if (approver_kind === "role") return role_name ?? t("role");
    if (approver_kind === "user") return decisions[0]?.person.name ?? t("user");
    return t(approver_kind);
  };
}

function DecisionLine({ decision }: { decision: Decision }) {
  const t = useTranslations("approvals");
  const { person, on_behalf_of, status, comment, decided_at } = decision;
  return (
    <li className="space-y-1">
      <p className="text-sm">
        <span className="font-medium">{person.name}</span>
        {on_behalf_of ? (
          <span className="text-muted-foreground">
            {" "}
            ({t("onBehalf", { name: on_behalf_of.name })})
          </span>
        ) : null}
        <span className="block text-xs text-muted-foreground">
          {t(`decision.${status}`)}
          {decided_at ? (
            <>
              {" · "}
              <DateTime value={decided_at} />
            </>
          ) : null}
        </span>
      </p>
      {comment ? (
        <p className="rounded-md bg-muted px-3 py-2 text-sm wrap-anywhere">
          {comment}
        </p>
      ) : null}
    </li>
  );
}

/** Who decides, who has decided, and what they said. */
export function StepList({ steps }: { steps: RequestStep[] }) {
  const t = useTranslations("approvals");
  const nameOf = useStepName();
  const waiting = steps.findIndex(({ state }) => state === "current");
  const done = steps.filter(({ state }) => state === "done").length;
  return (
    <ProgressSteps
      orientation="vertical"
      label={t("steps")}
      current={waiting === -1 ? done : waiting}
      steps={steps.map((step) => ({
        label: nameOf(step),
        detail:
          step.mode === "all" || step.decisions.length > 1
            ? t(`step.${step.mode}`)
            : undefined,
        state:
          step.state === "rejected"
            ? "failed"
            : step.state === "stopped"
              ? "skipped"
              : undefined,
        content: step.decisions.length ? (
          <ul className="mt-2 space-y-3">
            {step.decisions.map((decision, index) => (
              <DecisionLine
                key={`${decision.person.id}-${index}`}
                decision={decision}
              />
            ))}
          </ul>
        ) : undefined,
      }))}
    />
  );
}

/** The same, for a page of another module that only knows the id of the request. */
export function RequestSteps({ requestId }: { requestId: string }) {
  const { data, isLoading, error, refetch } = useGetRequestQuery(requestId);
  if (isLoading) return <LoadingSkeleton />;
  if (!data) return <ErrorState error={error} onRetry={refetch} />;
  return <StepList steps={data.steps} />;
}
