"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { LuListChecks } from "react-icons/lu";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { FormAlert } from "@/components/shared/form/form-alert";
import { LoadingButton } from "@/components/shared/loading-button";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ProgressSteps } from "@/components/shared/progress-steps";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { useCan } from "@/hooks/use-can";
import { applyApiError, toApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

import {
  useCreateEmployeeMutation,
  useListCustomFieldsQuery,
} from "../hrm.api";
import {
  emptyEmployee,
  employeeSchema,
  isInUse,
  personalValues,
  reachValues,
  workValues,
  type EmployeeValues,
} from "../schemas/employee.schema";
import type { CustomField } from "../types/hrm.types";
import {
  ContactFields,
  CustomFields,
  JobFields,
  PersonalFields,
  ReachFields,
  WorkFields,
} from "./employee-fields";
import { employeeHref } from "./employees-screen";

const LIST = "/app/hrm/employees";

const STEPS = ["personal", "job", "contact", "custom"] as const;
type Step = (typeof STEPS)[number];

/** Which fields each step holds: a step is left only when they are right. */
const FIELDS: Record<Step, FieldPath<EmployeeValues>[]> = {
  personal: Object.keys(personalValues()) as FieldPath<EmployeeValues>[],
  job: [
    ...(Object.keys(workValues()) as FieldPath<EmployeeValues>[]),
    ...["job" as const],
  ],
  contact: [
    ...(Object.keys(reachValues()) as FieldPath<EmployeeValues>[]),
    ...["contacts" as const],
  ],
  custom: ["custom"],
};

const stepOf = (field: string) =>
  STEPS.findIndex((step) =>
    FIELDS[step].some((name) => field === name || field.startsWith(`${name}.`))
  );

function EmployeeForm({ fields }: { fields: CustomField[] }) {
  const t = useTranslations("hrm");
  const tc = useTranslations("common");
  const tv = useTranslations("validation");
  const te = useTranslations("errors");
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [alert, setAlert] = useState<string | null>(null);
  const [create, { isLoading }] = useCreateEmployeeMutation();
  const { control, handleSubmit, setError, trigger } = useForm({
    resolver: zodResolver(employeeSchema(fields, tv)),
    defaultValues: emptyEmployee(fields),
  });
  const current = STEPS[step] ?? "personal";
  const isLast = step === STEPS.length - 1;

  const save = handleSubmit(async (body) => {
    setAlert(null);
    const { data, error } = await create(body);
    if (!error) {
      toast.success(t("employees.created", { name: data.name }));
      router.push(employeeHref(data.id));
      return;
    }
    const refused = toApiError(error).errors.map(({ field }) => field);
    const first = refused.map(stepOf).filter((index) => index >= 0);
    // The field has to be on the page before it can be marked.
    if (first.length > 0) setStep(Math.min(...first));
    setAlert(
      applyApiError(error, {
        fields: refused.filter(
          (field) => stepOf(field) >= 0
        ) as FieldPath<EmployeeValues>[],
        setError,
        t: te,
      })
    );
  });

  const goOn = async () => {
    if (await trigger(FIELDS[current], { shouldFocus: true })) {
      setStep(step + 1);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        if (isLast) return void save(event);
        // Enter in a field goes to the next step.
        event.preventDefault();
        void goOn();
      }}
      className="max-w-4xl space-y-5"
    >
      <ProgressSteps
        label={t("employees.steps.label")}
        steps={STEPS.map((name) => ({ label: t(`employees.steps.${name}`) }))}
        current={step}
      />
      <FormAlert message={alert} />
      <SectionCard
        title={t(`employees.steps.${current}`)}
        description={
          current === "contact" ? t("fields.emergencyHint") : undefined
        }
      >
        <FieldGroup className="gap-5">
          {current === "personal" ? <PersonalFields control={control} /> : null}
          {current === "job" ? (
            <>
              <WorkFields control={control} />
              <JobFields control={control} prefix="job." />
            </>
          ) : null}
          {current === "contact" ? (
            <>
              <ReachFields control={control} />
              <ContactFields
                control={control}
                prefix="contacts.0."
                isOptional
              />
            </>
          ) : null}
          {current === "custom" ? (
            fields.some(isInUse) ? (
              <CustomFields
                control={control}
                prefix="custom."
                fields={fields}
              />
            ) : (
              <EmptyState
                icon={LuListChecks}
                title={t("employees.customEmpty")}
                description={t("employees.customEmptyHint")}
              />
            )
          ) : null}
        </FieldGroup>
      </SectionCard>
      <div className="flex flex-wrap gap-2">
        {/* Without a key, a quick second click on Next would press Add. */}
        <LoadingButton
          key={isLast ? "save" : "next"}
          type="submit"
          isLoading={isLoading}
        >
          {t(isLast ? "employees.create" : "next")}
        </LoadingButton>
        {step > 0 ? (
          <Button
            type="button"
            variant="outline"
            disabled={isLoading}
            onClick={() => setStep(step - 1)}
          >
            {t("back")}
          </Button>
        ) : null}
        <Button variant="ghost" asChild>
          <Link href={LIST}>{tc("cancel")}</Link>
        </Button>
      </div>
    </form>
  );
}

export function NewEmployeeForm() {
  const t = useTranslations("hrm.employees");
  const can = useCan();
  const { data, isLoading, error, refetch } = useListCustomFieldsQuery();
  if (!can("hrm.employee.create")) {
    return (
      <ErrorState
        title={t("notAllowed")}
        action={
          <Button variant="outline" asChild>
            <Link href={LIST}>{t("backToList")}</Link>
          </Button>
        }
      />
    );
  }
  if (isLoading) return <LoadingSkeleton surface="page" />;
  if (!data) return <ErrorState error={error} onRetry={refetch} />;
  return <EmployeeForm fields={data} />;
}
