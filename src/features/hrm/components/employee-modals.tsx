"use client";

import { useTranslations } from "next-intl";

import { FormDatePicker } from "@/components/shared/form/form-date-picker";
import { FormTextarea } from "@/components/shared/form/form-textarea";
import { SchemaModal } from "@/components/shared/form/schema-modal";
import {
  calendarDateOf,
  DEFAULT_TIMEZONE,
  formatCalendarDate,
} from "@/lib/date";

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
    <SchemaModal
      {...state}
      title={t("editPersonal")}
      schema={personalSchema(tv)}
      values={personalValues(employee)}
      save={(values) => save(withoutEmptyNumbers(values))}
      onClose={onClose}
    >
      {(control) => <PersonalFields control={control} row={employee} />}
    </SchemaModal>
  );
}

export function WorkModal({ employee, onClose }: EmployeeModalProps) {
  const t = useTranslations("hrm.employee");
  const tv = useTranslations("validation");
  const { save, ...state } = useSaveEmployee(employee);
  return (
    <SchemaModal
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
    </SchemaModal>
  );
}

export function ReachModal({ employee, onClose }: EmployeeModalProps) {
  const t = useTranslations("hrm.employee");
  const tv = useTranslations("validation");
  return (
    <SchemaModal
      {...useSaveEmployee(employee)}
      title={t("editContact")}
      schema={reachSchema(tv)}
      values={reachValues(employee)}
      onClose={onClose}
    >
      {(control) => <ReachFields control={control} />}
    </SchemaModal>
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
    <SchemaModal
      {...state}
      title={t("editCustom")}
      schema={customSchema(fields, tv)}
      values={customValues(fields, employee.custom)}
      save={(custom) => save({ custom })}
      prefix="custom."
      onClose={onClose}
    >
      {(control) => <CustomFields control={control} fields={fields} />}
    </SchemaModal>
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
    <SchemaModal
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
    </SchemaModal>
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
    <SchemaModal
      title={t(contact ? "editContactPerson" : "addContact")}
      schema={contactSchema(tv)}
      values={contactValues(contact)}
      save={(body) => save({ id: employeeId, contactId: contact?.id, body })}
      isLoading={isLoading}
      saved={() => t(contact ? "contactSaved" : "contactAdded")}
      onClose={onClose}
    >
      {(control) => <ContactFields control={control} />}
    </SchemaModal>
  );
}
