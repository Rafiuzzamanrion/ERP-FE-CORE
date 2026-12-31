"use client";

import { useTranslations } from "next-intl";
import { useFieldArray, useWatch, type Control } from "react-hook-form";
import { LuArrowDown, LuArrowUp, LuPlus, LuTrash2 } from "react-icons/lu";

import { FormInput } from "@/components/shared/form/form-input";
import { FormMultiSelect } from "@/components/shared/form/form-multi-select";
import { FormSelect } from "@/components/shared/form/form-select";
import { FormSwitch } from "@/components/shared/form/form-switch";
import { SchemaModal } from "@/components/shared/form/schema-modal";
import { IconButton } from "@/components/shared/icon-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useSession } from "@/components/providers/session-provider";
import { useOrgOptions } from "@/features/hrm/hooks/use-org-options";
import { useListRolesQuery } from "@/features/rbac/rbac.api";

import { useSaveWorkflowMutation } from "../approvals.api";
import {
  stepValues,
  workflowSchema,
  workflowValues,
  type WorkflowValues,
} from "../schemas/approvals.schema";
import {
  APPROVER_KINDS,
  ESCALATE_TO,
  MAX_LINE_LEVEL,
  MAX_STEPS,
  STEP_MODES,
  type Workflow,
  type WorkflowInput,
  type WorkflowStep,
} from "../types/approvals.types";
import { FormColleague } from "./form-colleague";

type WorkflowControl = Control<WorkflowValues, unknown, WorkflowInput>;

/** Units of the organisation belong to HRM, so without it there are none to choose. */
function UnitConditions({ control }: { control: WorkflowControl }) {
  const t = useTranslations("approvals.settings");
  const departments = useOrgOptions("departments");
  const branches = useOrgOptions("branches");
  const entities = useOrgOptions("legal-entities");
  const lists = [
    { name: "department_ids", label: t("departments"), options: departments },
    { name: "branch_ids", label: t("branches"), options: branches },
    { name: "legal_entity_ids", label: t("entities"), options: entities },
  ] as const;
  return lists.map((list) => (
    <FormMultiSelect
      key={list.name}
      control={control}
      emptyLabel={t("everything")}
      {...list}
    />
  ));
}

function StepCard({
  control,
  index,
  count,
  saved,
  onMove,
  onRemove,
}: {
  control: WorkflowControl;
  index: number;
  count: number;
  /** The saved step, for the names of the people in it. */
  saved?: WorkflowStep;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  const t = useTranslations("approvals.settings");
  const { data: roles = [] } = useListRolesQuery();
  const step = useWatch({ control, name: `steps.${index}` });
  const roleOptions = roles.map(({ id, name }) => ({ value: id, label: name }));
  const number = index + 1;
  const at = <K extends keyof WorkflowValues["steps"][number]>(field: K) =>
    `steps.${index}.${field}` as const;
  const personOf = (id?: string | null, name?: string | null) =>
    id && name ? { id, name } : null;
  return (
    <Card className="shadow-none">
      <CardContent className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold">{t("step", { number })}</h4>
          <div className="flex gap-1">
            <IconButton
              type="button"
              label={t("moveUp", { number })}
              disabled={index === 0}
              onClick={() => onMove(index - 1)}
            >
              <LuArrowUp />
            </IconButton>
            <IconButton
              type="button"
              label={t("moveDown", { number })}
              disabled={index === count - 1}
              onClick={() => onMove(index + 1)}
            >
              <LuArrowDown />
            </IconButton>
            <IconButton
              type="button"
              label={t("removeStep", { number })}
              disabled={count === 1}
              onClick={onRemove}
            >
              <LuTrash2 />
            </IconButton>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormSelect
            control={control}
            name={at("approver_kind")}
            label={t("approver")}
            options={APPROVER_KINDS.map((value) => ({
              value,
              label: t(`kinds.${value}`),
            }))}
            required
          />
          {step?.approver_kind === "line_manager" ? (
            <FormSelect
              control={control}
              name={at("line_level")}
              label={t("level")}
              options={Array.from({ length: MAX_LINE_LEVEL }, (_, level) => ({
                value: String(level + 1),
                label: t(
                  `levels.${String(level + 1)}` as Parameters<typeof t>[0]
                ),
              }))}
              required
            />
          ) : null}
          {step?.approver_kind === "role" ? (
            <FormSelect
              control={control}
              name={at("approver_role")}
              label={t("role")}
              options={roleOptions}
              required
            />
          ) : null}
          {step?.approver_kind === "user" ? (
            <FormColleague
              control={control}
              name={at("approver_user")}
              current={personOf(saved?.approver_ref, saved?.approver_name)}
              label={t("person")}
              required
            />
          ) : null}
          <FormSelect
            control={control}
            name={at("mode")}
            label={t("mode")}
            options={STEP_MODES.map((value) => ({
              value,
              label: t(`modes.${value}`),
            }))}
            required
          />
          <FormInput
            control={control}
            name={at("escalate_after_hours")}
            label={t("after")}
            hint={t("afterHint")}
            inputMode="numeric"
          />
          <FormSelect
            control={control}
            name={at("escalate_to")}
            label={t("passTo")}
            emptyLabel={t("passToDefault")}
            options={ESCALATE_TO.map((value) => ({
              value,
              label: t(`to.${value}`),
            }))}
          />
          {step?.escalate_to === "role" ? (
            <FormSelect
              control={control}
              name={at("escalate_role")}
              label={t("role")}
              options={roleOptions}
              required
            />
          ) : null}
          {step?.escalate_to === "user" ? (
            <FormColleague
              control={control}
              name={at("escalate_user")}
              current={personOf(
                saved?.escalate_to_ref,
                saved?.escalate_to_name
              )}
              label={t("person")}
              required
            />
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function StepFields({
  control,
  saved,
}: {
  control: WorkflowControl;
  saved: WorkflowStep[];
}) {
  const t = useTranslations("approvals.settings");
  const { fields, append, move, remove } = useFieldArray({
    control,
    name: "steps",
  });
  return (
    <section className="space-y-3">
      <h3 className="font-semibold">{t("steps")}</h3>
      {fields.map((field, index) => (
        <StepCard
          key={field.id}
          control={control}
          index={index}
          count={fields.length}
          // Steps move, so the saved one is found by the person in it.
          saved={saved.find(
            ({ approver_ref, escalate_to_ref }) =>
              (approver_ref !== null && approver_ref === field.approver_user) ||
              (escalate_to_ref !== null &&
                escalate_to_ref === field.escalate_user)
          )}
          onMove={(to) => move(index, to)}
          onRemove={() => remove(index)}
        />
      ))}
      {fields.length < MAX_STEPS ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => append(stepValues())}
        >
          <LuPlus aria-hidden />
          {t("addStep")}
        </Button>
      ) : null}
    </section>
  );
}

interface WorkflowModalProps {
  subjectType: string;
  /** Without one, it makes a new one. */
  workflow?: Workflow;
  onClose: () => void;
}

export function WorkflowModal({
  subjectType,
  workflow,
  onClose,
}: WorkflowModalProps) {
  const t = useTranslations("approvals.settings");
  const tv = useTranslations("validation");
  const hasUnits = useSession().modules.includes("hrm");
  const [save, { isLoading }] = useSaveWorkflowMutation();
  return (
    <SchemaModal<WorkflowValues, WorkflowInput>
      title={t(workflow ? "edit" : "add")}
      description={workflow?.is_default ? t("defaultHint") : undefined}
      className="sm:max-w-3xl"
      schema={workflowSchema(tv)}
      values={workflowValues(workflow)}
      save={(body) =>
        save({
          id: workflow?.id,
          body: workflow ? body : { ...body, subject_type: subjectType },
        })
      }
      isLoading={isLoading}
      saved={({ name }) => t("saved", { name })}
      onClose={onClose}
    >
      {(control) => (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormInput
              control={control}
              name="name"
              label={t("name")}
              autoComplete="off"
              required
            />
            <FormInput
              control={control}
              name="priority"
              label={t("priority")}
              hint={t("priorityHint")}
              inputMode="numeric"
              required
            />
          </div>
          {workflow?.is_default ? null : (
            <>
              <FormSwitch
                control={control}
                name="active"
                label={t("active")}
                hint={t("activeHint")}
              />
              <section className="space-y-3">
                <h3 className="font-semibold">{t("conditions")}</h3>
                <p className="text-sm text-muted-foreground">
                  {t("conditionsHint")}
                </p>
                <div className="grid gap-5 sm:grid-cols-2">
                  {hasUnits ? <UnitConditions control={control} /> : null}
                  <FormInput
                    control={control}
                    name="amount_min"
                    label={t("amountFrom")}
                    inputMode="decimal"
                  />
                  <FormInput
                    control={control}
                    name="amount_max"
                    label={t("amountTo")}
                    inputMode="decimal"
                  />
                </div>
              </section>
            </>
          )}
          <StepFields control={control} saved={workflow?.steps ?? []} />
        </>
      )}
    </SchemaModal>
  );
}
