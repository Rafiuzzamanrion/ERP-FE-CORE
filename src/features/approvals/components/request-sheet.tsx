"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import { DetailsList } from "@/components/shared/details-list";
import { ErrorState } from "@/components/shared/error-state";
import { FormTextarea } from "@/components/shared/form/form-textarea";
import { LoadingButton } from "@/components/shared/loading-button";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { useConfirm } from "@/components/shared/use-confirm";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useApiAction } from "@/hooks/use-api-action";
import { useLabel } from "@/hooks/use-label";
import { formatCalendarDate, formatDate } from "@/lib/date";

import {
  useDecideTaskMutation,
  useGetRequestQuery,
  useWithdrawRequestMutation,
} from "../approvals.api";
import { commentSchema } from "../schemas/approvals.schema";
import type { Fact, RequestDetail } from "../types/approvals.types";
import { RequestStatusBadge } from "./request-status";
import { StepList } from "./request-steps";

function DecideForm({
  taskId,
  onDone,
}: {
  taskId: string;
  onDone: () => void;
}) {
  const t = useTranslations("approvals");
  const tv = useTranslations("validation");
  const act = useApiAction();
  const [decide, { isLoading, originalArgs }] = useDecideTaskMutation();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(commentSchema(tv)),
    defaultValues: { comment: "" },
  });
  const send = (approve: boolean) =>
    handleSubmit(async ({ comment }) => {
      if (!approve && !comment) {
        setError(
          "comment",
          { message: tv("commentToReject") },
          { shouldFocus: true }
        );
        return;
      }
      const isDone = await act(
        decide({ id: taskId, approve, comment }),
        t(approve ? "approved" : "rejected")
      );
      if (isDone) onDone();
    });
  return (
    <form
      noValidate
      onSubmit={(event) => event.preventDefault()}
      className="space-y-4"
    >
      <FormTextarea
        control={control}
        name="comment"
        label={t("comment")}
        hint={t("commentHint")}
        rows={2}
      />
      <div className="flex flex-wrap justify-end gap-2.5">
        <LoadingButton
          type="button"
          variant="outline"
          disabled={isLoading}
          isLoading={isLoading && originalArgs?.approve === false}
          onClick={send(false)}
        >
          {t("reject")}
        </LoadingButton>
        <LoadingButton
          type="button"
          disabled={isLoading}
          isLoading={isLoading && originalArgs?.approve === true}
          onClick={send(true)}
        >
          {t("approve")}
        </LoadingButton>
      </div>
    </form>
  );
}

function useFactText() {
  const t = useTranslations("approvals");
  const label = useLabel();
  const te = useTranslations("hrm.types");
  return ({ key, kind, value, before }: Fact) => {
    const show = (item: string | null) => {
      if (item === null) return t("nothing");
      if (kind === "date") return formatCalendarDate(item);
      return kind === "employment_type"
        ? te(item as Parameters<typeof te>[0])
        : item;
    };
    // Only a change has something before it. Facts such as the reason have not.
    const isPlain = before === null && !CHANGES.has(key);
    return {
      label: label("facts", key),
      value: isPlain
        ? show(value)
        : t("factChange", { before: show(before), after: show(value) }),
    };
  };
}

/** The facts that go from one value to another, also when there was none before. */
const CHANGES = new Set([
  ...["department", "branch", "legal_entity", "cost_centre", "manager"],
  ...["designation", "grade", "employment_type"],
  ...["probation_end_date", "contract_end_date"],
]);

function RequestBody({
  request,
  onClose,
}: {
  request: RequestDetail;
  onClose: () => void;
}) {
  const t = useTranslations("approvals");
  const act = useApiAction();
  const { ask, dialog } = useConfirm();
  const [withdraw] = useWithdrawRequestMutation();
  const textOf = useFactText();
  const askToWithdraw = () =>
    ask({
      title: t("withdrawTitle"),
      description: t("withdrawHint"),
      confirmLabel: t("withdraw"),
      isDestructive: true,
      run: async () => {
        if (await act(withdraw(request.id), t("withdrawn"))) onClose();
      },
    });
  return (
    <>
      <div className="flex-1 space-y-6 overflow-y-auto px-4 pb-4">
        <RequestStatusBadge status={request.status} />
        {request.facts.length ? (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">{t("facts")}</h3>
            <DetailsList items={request.facts.map(textOf)} />
          </section>
        ) : null}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">{t("steps")}</h3>
          <StepList steps={request.steps} />
        </section>
      </div>
      {request.my_task_id || request.can_withdraw ? (
        <SheetFooter className="border-t">
          {request.my_task_id ? (
            <DecideForm taskId={request.my_task_id} onDone={onClose} />
          ) : null}
          {request.can_withdraw ? (
            <Button
              variant="outline"
              className="self-end"
              onClick={askToWithdraw}
            >
              {t("withdraw")}
            </Button>
          ) : null}
        </SheetFooter>
      ) : null}
      {dialog}
    </>
  );
}

interface RequestSheetProps {
  requestId: string;
  onClose: () => void;
}

/** One request: what it changes, who decides, and what the person can do now. */
export function RequestSheet({ requestId, onClose }: RequestSheetProps) {
  const t = useTranslations("approvals");
  const { data, isLoading, error, refetch } = useGetRequestQuery(requestId, {
    refetchOnMountOrArgChange: true,
  });
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{data?.summary ?? t("columns.summary")}</SheetTitle>
          <SheetDescription>
            {data
              ? t("requestedByOn", {
                  name: data.requested_by.name,
                  date: formatDate(data.created_at),
                })
              : null}
          </SheetDescription>
        </SheetHeader>
        {data ? (
          <RequestBody request={data} onClose={onClose} />
        ) : isLoading ? (
          <LoadingSkeleton className="px-4" />
        ) : (
          <ErrorState className="mx-4" error={error} onRetry={refetch} />
        )}
      </SheetContent>
    </Sheet>
  );
}
