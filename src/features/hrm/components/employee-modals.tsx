"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import {
  useForm,
  type Control,
  type DefaultValues,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import type { z } from "zod";

import { FormDatePicker } from "@/components/shared/form/form-date-picker";
import { FormModal } from "@/components/shared/form/form-modal";
import { FormTextarea } from "@/components/shared/form/form-textarea";
import {
  calendarDateOf,
  DEFAULT_TIMEZONE,
  formatCalendarDate,
} from "@/lib/date";
import { applyApiError, toApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

import {
  useChangeJobMutation,
  useSaveContactMutation,
  useUpdateEmployeeMutation,
} from "../hrm.api";
import {
  contactSchema,
  contactValues,
  customSchema,
  customValues,
  jobChangeSchema,
  jobValues,
  personalSchema,
  personalValues,
  reachSchema,
  reachValues,
  withoutEmptyNumbers,
  workSchema,
  workValues,
} from "../schemas/employee.schema";
import type { Contact, CustomField, Employee, Job } from "../types/hrm.types";
import {
  ContactFields,
  CustomFields,
  JobFields,
  PersonalFields,
  ReachFields,
  WorkFields,
} from "./employee-fields";

interface PartModalProps<TIn extends FieldValues, TOut> {
  title: string;
  description?: string;
  submitLabel?: string;
  schema: z.ZodType<TOut, TIn>;
  values: TIn;
  /** Sends the values, and resolves to the answer of the API. */
  save: (values: TOut) => Promise<{ error?: unknown }>;
  isLoading: boolean;
  saved: (values: TOut) => string;
  /** Where the API's field names start, such as "custom." for the custom fields. */
  prefix?: string;
  onClose: () => void;
  children: (control: Control<TIn, unknown, TOut>) => ReactNode;
}

/** One form in a dialog. The forms of the profile differ in schema and fields only. */
function PartModal<TIn extends FieldValues, TOut extends FieldValues>({
  title,
  description,
  submitLabel,
  schema,
  values,
  save,
  isLoading,
  saved,
  prefix = "",
  onClose,
  children,
}: PartModalProps<TIn, TOut>) {
  const t = useTranslations("hrm");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const { control, handleSubmit, setError } = useForm<TIn, unknown, TOut>({
    resolver: zodResolver(schema),
    defaultValues: values as DefaultValues<TIn>,
  });

  const submit = handleSubmit(async (body) => {
    setAlert(null);
    const { error } = await save(body);
    if (error) {
      const { code, errors } = toApiError(error);
      const named = errors.map((item) => ({
        ...item,
        field: item.field.startsWith(prefix)
          ? item.field.slice(prefix.length)
          : item.field,
      }));
      setAlert(
        applyApiError(
          { status: 422, data: { code, errors: named } },
          {
            fields: named
              .map(({ field }) => field)
              .filter(
                (field) => (field.split(".")[0] ?? "") in values
              ) as FieldPath<TIn>[],
            setError,
            t: te,
          }
        )
      );
      return;
    }
    toast.success(saved(body));
    onClose();
  });

  return (
    <FormModal
      title={title}
      description={description}
      submitLabel={submitLabel ?? t("save")}
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      {children(control)}
    </FormModal>
  );
}

interface EmployeeModalProps {
  employee: Employee;
  onClose: () => void;
}

function useSaveEmployee(employee: Employee) {
  const t = useTranslations("hrm.org");
  const [update, { isLoading }] = useUpdateEmployeeMutation();
  return {
    isLoading,
    save: (body: Record<string, unknown>) => update({ id: employee.id, body }),
    saved: () => t("updated", { name: employee.name }),
  };
}

export function PersonalModal({ employee, onClose }: EmployeeModalProps) {
  const t = useTranslations("hrm.employee");
  const tv = useTranslations("validation");
  const { save, ...state } = useSaveEmployee(employee);
  return (
    <PartModal
      {...state}
      title={t("editPersonal")}
      schema={personalSchema(tv)}
      values={personalValues(employee)}
      save={(values) => save(withoutEmptyNumbers(values))}
      onClose={onClose}
    >
      {(control) => <PersonalFields control={control} row={employee} />}
    </PartModal>
  );
}

export function WorkModal({ employee, onClose }: EmployeeModalProps) {
  const t = useTranslations("hrm.employee");
  const tv = useTranslations("validation");
  const { save, ...state } = useSaveEmployee(employee);
  return (
    <PartModal
      {...state}
      title={t("editWork")}
      schema={workSchema(tv)}
      values={workValues(employee)}
      // Only what changed: not everybody may link an account or set each status.
      save={(values) =>
        save(
          Object.fromEntries(
            Object.entries(values).filter(
              ([name, value]) => value !== employee[name as keyof Employee]
            )
          )
        )
      }
      onClose={onClose}
    >
      {(control) => <WorkFields control={control} row={employee} />}
    </PartModal>
  );
}

export function ReachModal({ employee, onClose }: EmployeeModalProps) {
  const t = useTranslations("hrm.employee");
  const tv = useTranslations("validation");
  return (
    <PartModal
      {...useSaveEmployee(employee)}
      title={t("editContact")}
      schema={reachSchema(tv)}
      values={reachValues(employee)}
      onClose={onClose}
    >
      {(control) => <ReachFields control={control} />}
    </PartModal>
  );
}

export function CustomModal({
  employee,
  fields,
  onClose,
}: EmployeeModalProps & { fields: CustomField[] }) {
  const t = useTranslations("hrm.employee");
  const tv = useTranslations("validation");
  const { save, ...state } = useSaveEmployee(employee);
  return (
    <PartModal
      {...state}
      title={t("editCustom")}
      schema={customSchema(fields, tv)}
      values={customValues(fields, employee.custom)}
      save={(custom) => save({ custom })}
      prefix="custom."
      onClose={onClose}
    >
      {(control) => <CustomFields control={control} fields={fields} />}
    </PartModal>
  );
}

export function JobChangeModal({
  employee,
  job,
  isPlan,
  onClose,
}: EmployeeModalProps & {
  /** What the form starts from. */
  job: Job;
  /** A change on a later day. Otherwise it corrects the past or today. */
  isPlan: boolean;
}) {
  const t = useTranslations("hrm.job");
  const tv = useTranslations("validation");
  const [change, { isLoading }] = useChangeJobMutation();
  const today = calendarDateOf(new Date().toISOString(), DEFAULT_TIMEZONE);
  return (
    <PartModal
      title={t(isPlan ? "planTitle" : "correctTitle")}
      description={t(isPlan ? "planHint" : "correctHint")}
      schema={jobChangeSchema(isPlan, today, tv)}
      values={{ ...jobValues(job), effective_from: "", note: "" }}
      save={(body) => change({ id: employee.id, body })}
      isLoading={isLoading}
      saved={({ effective_from }) =>
        isPlan
          ? t("planned", { date: formatCalendarDate(effective_from) })
          : t("corrected")
      }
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
          <JobFields control={control} job={job} except={employee.id} />
          <FormTextarea
            control={control}
            name="note"
            label={t("note")}
            rows={2}
          />
        </>
      )}
    </PartModal>
  );
}

export function ContactModal({
  employeeId,
  contact,
  onClose,
}: {
  employeeId: string;
  contact?: Contact;
  onClose: () => void;
}) {
  const t = useTranslations("hrm.employee");
  const tv = useTranslations("validation");
  const [save, { isLoading }] = useSaveContactMutation();
  return (
    <PartModal
      title={t(contact ? "editContactPerson" : "addContact")}
      schema={contactSchema(tv)}
      values={contactValues(contact)}
      save={(body) => save({ id: employeeId, contactId: contact?.id, body })}
      isLoading={isLoading}
      saved={() => t(contact ? "contactSaved" : "contactAdded")}
      onClose={onClose}
    >
      {(control) => <ContactFields control={control} />}
    </PartModal>
  );
}
