"use client";

import { useTranslations } from "next-intl";
import { useWatch, type Control } from "react-hook-form";
import { LuTriangleAlert } from "react-icons/lu";

import { DetailsList } from "@/components/shared/details-list";
import { ErrorState } from "@/components/shared/error-state";
import { FormDatePicker } from "@/components/shared/form/form-date-picker";
import { FormInput } from "@/components/shared/form/form-input";
import { FormSelect } from "@/components/shared/form/form-select";
import { FormTextarea } from "@/components/shared/form/form-textarea";
import { SchemaModal } from "@/components/shared/form/schema-modal";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { Modal } from "@/components/shared/modal";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useCan } from "@/hooks/use-can";
import {
  calendarDateOf,
  DEFAULT_TIMEZONE,
  formatCalendarDate,
} from "@/lib/date";

import { useChoices } from "../hooks/use-choices";
import {
  useGetEmployeeQuery,
  useListDocumentsQuery,
  useRequestLifecycleMutation,
} from "../hrm.api";
import {
  fieldsOf,
  lifecycleSchema,
  lifecycleValues,
  type LifecycleField,
} from "../schemas/lifecycle.schema";
import {
  EMPLOYMENT_TYPES,
  type Employee,
  type LifecycleInput,
  type LifecycleType,
  type OrgKind,
  type Ref,
} from "../types/hrm.types";
import { FormOrgUnit } from "./form-org-unit";
import { FormEmployee, toPerson } from "./form-person";

type FormControl = Control<Record<string, string>, unknown, LifecycleInput>;

/** The fields that choose a unit of the organisation. */
const UNITS = {
  legal_entity_id: ["legal-entities", "legal_entity"],
  branch_id: ["branches", "branch"],
  department_id: ["departments", "department"],
  designation_id: ["designations", "designation"],
  grade_id: ["grades", "grade"],
  cost_centre_id: ["cost-centres", "cost_centre"],
} as const satisfies Partial<
  Record<LifecycleField, [OrgKind, keyof Employee["job"]]>
>;
const isUnit = (field: LifecycleField): field is keyof typeof UNITS =>
  field in UNITS;
const isOptional = (field: LifecycleField) =>
  field === "grade_id" ||
  field === "cost_centre_id" ||
  field === "manager_employee_id";

const today = () => calendarDateOf(new Date().toISOString(), DEFAULT_TIMEZONE);

function useNowText({ job, ...employee }: Employee) {
  const types = useTranslations("hrm.types");
  return (field: LifecycleField) => {
    if (isUnit(field)) return (job[UNITS[field][1]] as Ref | null)?.name;
    if (field === "manager_employee_id") return job.manager?.name;
    if (field === "employment_type") return types(job.employment_type);
    const day = employee[field];
    return day ? formatCalendarDate(day) : null;
  };
}

function ChangeField({
  control,
  field,
  employee,
}: {
  control: FormControl;
  field: LifecycleField;
  employee: Employee;
}) {
  const t = useTranslations("hrm.fields");
  const choices = useChoices();
  const { job } = employee;
  const props = {
    control,
    name: field,
    label: t(field),
    required: !isOptional(field),
  };
  if (isUnit(field)) {
    const [kind, key] = UNITS[field];
    return <FormOrgUnit {...props} kind={kind} current={job[key]} />;
  }
  if (field === "manager_employee_id") {
    return (
      <FormEmployee
        {...props}
        current={job.manager && toPerson(job.manager)}
        except={employee.id}
      />
    );
  }
  return field === "employment_type" ? (
    <FormSelect {...props} options={choices("types", EMPLOYMENT_TYPES)} />
  ) : (
    <FormDatePicker {...props} />
  );
}

/** What is true now beside what will be true. */
function SideBySide({
  control,
  type,
  employee,
}: {
  control: FormControl;
  type: LifecycleType;
  employee: Employee;
}) {
  const t = useTranslations("hrm.lifecycle");
  const tf = useTranslations("hrm.fields");
  const nowText = useNowText(employee);
  const day = useWatch({ control, name: "effective_from" });
  const employment = useWatch({ control, name: "employment_type" });
  const fields = fieldsOf(type);
  // Only a contract has a last day.
  const shown = fields.filter(
    (field) =>
      field !== "contract_end_date" ||
      fields.length === 1 ||
      employment === "contract"
  );
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <section className="rounded-lg bg-muted p-4">
        <h3 className="text-sm font-semibold">{t("now")}</h3>
        <DetailsList
          className="sm:grid-cols-1 sm:[&>*:nth-child(2)]:border-t"
          items={fields.map((field) => ({
            label: tf(field),
            value: nowText(field),
          }))}
        />
      </section>
      <section className="space-y-4 sm:py-4">
        <h3 className="text-sm font-semibold">
          {day ? t("then", { date: formatCalendarDate(day) }) : t("thenOpen")}
        </h3>
        {shown.map((field) => (
          <ChangeField
            key={field}
            control={control}
            field={field}
            employee={employee}
          />
        ))}
      </section>
    </div>
  );
}

function BackDatedWarning({ control }: { control: FormControl }) {
  const t = useTranslations("hrm.lifecycle");
  const day = useWatch({ control, name: "effective_from" });
  if (!day || day >= today()) return null;
  return (
    <Alert variant="warning">
      <LuTriangleAlert aria-hidden />
      <AlertDescription>{t("backDated")}</AlertDescription>
    </Alert>
  );
}

function DocumentField({
  control,
  employeeId,
}: {
  control: FormControl;
  employeeId: string;
}) {
  const t = useTranslations("hrm.lifecycle");
  const { data = [] } = useListDocumentsQuery({ employeeId, state: "active" });
  if (data.length === 0) return null;
  return (
    <FormSelect
      control={control}
      name="document_id"
      label={t("document")}
      emptyLabel={t("noDocument")}
      options={data.map(({ id, title, type }) => ({
        value: id,
        label: title || type.name,
      }))}
    />
  );
}

interface LifecycleModalProps {
  employeeId: string;
  type: LifecycleType;
  onClose: () => void;
}

function LifecycleForm({
  employee,
  type,
  onClose,
}: Omit<LifecycleModalProps, "employeeId"> & { employee: Employee }) {
  const t = useTranslations("hrm.lifecycle");
  const tv = useTranslations("validation");
  const canSeeDocuments = useCan()("hrm.document.read");
  const [request, { isLoading }] = useRequestLifecycleMutation();
  return (
    <SchemaModal<Record<string, string>, LifecycleInput>
      title={t(`types.${type}`)}
      description={`${employee.name} (${employee.employee_code})`}
      className="sm:max-w-3xl"
      submitLabel={t("send")}
      schema={lifecycleSchema(type, employee, tv)}
      values={lifecycleValues(type, employee)}
      prefix="changes."
      save={(body) => request({ employeeId: employee.id, body })}
      isLoading={isLoading}
      saved={() => t("sent")}
      onClose={onClose}
    >
      {(control) => (
        <>
          <FormDatePicker
            control={control}
            name="effective_from"
            label={t("effective_from")}
            required
          />
          <BackDatedWarning control={control} />
          <SideBySide control={control} type={type} employee={employee} />
          <FormInput
            control={control}
            name="reason"
            label={t("reason")}
            required
          />
          <FormTextarea
            control={control}
            name="note"
            label={t("note")}
            rows={2}
          />
          {canSeeDocuments ? (
            <DocumentField control={control} employeeId={employee.id} />
          ) : null}
        </>
      )}
    </SchemaModal>
  );
}

/** Asks for a promotion, a transfer and so on. Nothing changes before it is approved. */
export function LifecycleModal({
  employeeId,
  type,
  onClose,
}: LifecycleModalProps) {
  const t = useTranslations("hrm.lifecycle.types");
  const { data, isLoading, error, refetch } = useGetEmployeeQuery(employeeId);
  if (data) {
    return <LifecycleForm employee={data} type={type} onClose={onClose} />;
  }
  return (
    <Modal open onOpenChange={onClose} title={t(type)}>
      {isLoading ? (
        <LoadingSkeleton variant="form" />
      ) : (
        <ErrorState error={error} onRetry={refetch} />
      )}
    </Modal>
  );
}
