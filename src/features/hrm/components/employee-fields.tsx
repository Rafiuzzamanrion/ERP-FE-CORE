"use client";

import { useTranslations } from "next-intl";
import type { Control, FieldPath, FieldValues } from "react-hook-form";

import { FormDatePicker } from "@/components/shared/form/form-date-picker";
import { FormInput } from "@/components/shared/form/form-input";
import { FormPhone } from "@/components/shared/form/form-phone";
import { FormSelect } from "@/components/shared/form/form-select";
import { useCan } from "@/hooks/use-can";

import { useChoices } from "../hooks/use-choices";
import type {
  contactValues,
  customValues,
  jobValues,
  personalValues,
  reachValues,
  workValues,
} from "../schemas/employee.schema";
import { isInUse } from "../schemas/employee.schema";
import {
  BLOOD_GROUPS,
  EMPLOYMENT_TYPES,
  FESTIVAL_GROUPS,
  GENDERS,
  MARITAL_STATUSES,
  PERSONAL_NUMBERS,
  SETTABLE_STATUSES,
  type CustomField,
  type Employee,
  type EmployeeStatus,
  type Job,
} from "../types/hrm.types";
import { AddressFields } from "./address-fields";
import { FormOrgUnit } from "./form-org-unit";
import { FormAccount, FormEmployee, toPerson } from "./form-person";

/**
 * The parts of an employee's form. The new employee page shows all of them, and each
 * dialog of the profile shows one. `prefix` says where the values are in the form.
 */
interface PartProps<T extends FieldValues, TOutput> {
  control: Control<T, unknown, TOutput>;
  prefix?: string;
}

/** The parts know their own fields. The form around them has more. */
const pathsOf =
  <T extends FieldValues>(prefix = "") =>
  <Part extends object>(name: keyof Part & string) =>
    `${prefix}${name}` as FieldPath<T>;

const Grid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid gap-5 sm:grid-cols-2">{children}</div>
);

export function PersonalFields<T extends FieldValues, TOutput>({
  control,
  row,
}: PartProps<T, TOutput> & { row?: Employee }) {
  const t = useTranslations("hrm");
  const choices = useChoices();
  const at = pathsOf<T>()<ReturnType<typeof personalValues>>;
  return (
    <>
      <Grid>
        <FormInput
          control={control}
          name={at("first_name")}
          label={t("fields.first_name")}
          autoComplete="off"
          required
        />
        <FormInput
          control={control}
          name={at("last_name")}
          label={t("fields.last_name")}
          autoComplete="off"
        />
        <FormInput
          control={control}
          name={at("name_bn")}
          label={t("fields.name_bn")}
          autoComplete="off"
        />
        <FormDatePicker
          control={control}
          name={at("date_of_birth")}
          label={t("fields.date_of_birth")}
        />
        <FormSelect
          control={control}
          name={at("gender")}
          label={t("fields.gender")}
          emptyLabel={t("none")}
          options={choices("genders", GENDERS)}
        />
        <FormSelect
          control={control}
          name={at("marital_status")}
          label={t("fields.marital_status")}
          emptyLabel={t("none")}
          options={choices("maritals", MARITAL_STATUSES)}
        />
        <FormSelect
          control={control}
          name={at("blood_group")}
          label={t("fields.blood_group")}
          emptyLabel={t("none")}
          options={BLOOD_GROUPS.map((group) => ({
            value: group,
            label: group,
          }))}
        />
        <FormSelect
          control={control}
          name={at("festival_group")}
          label={t("fields.festival_group")}
          hint={t("fields.festivalHint")}
          emptyLabel={t("none")}
          options={choices("festivals", FESTIVAL_GROUPS)}
        />
      </Grid>
      <Grid>
        {PERSONAL_NUMBERS.map((name) => {
          const value = row?.[name];
          return (
            <FormInput
              key={name}
              control={control}
              name={at(name)}
              label={t(`fields.${name}`)}
              hint={value ? t("org.keepNumber", { value }) : undefined}
              autoComplete="off"
            />
          );
        })}
      </Grid>
    </>
  );
}

export function WorkFields<T extends FieldValues, TOutput>({
  control,
  row,
}: PartProps<T, TOutput> & { row?: Employee }) {
  const t = useTranslations("hrm");
  const choices = useChoices();
  const canLink = useCan()("users.user.read");
  const at = pathsOf<T>()<ReturnType<typeof workValues>>;
  const statuses: readonly EmployeeStatus[] = SETTABLE_STATUSES;
  return (
    <>
      <Grid>
        <FormDatePicker
          control={control}
          name={at("join_date")}
          label={t("fields.join_date")}
          required
        />
        <FormSelect
          control={control}
          name={at("status")}
          label={t("fields.status")}
          options={choices(
            "status_values",
            row && !statuses.includes(row.status)
              ? [row.status, ...statuses]
              : statuses
          )}
          required
        />
        <FormDatePicker
          control={control}
          name={at("contract_end_date")}
          label={t("fields.contract_end_date")}
        />
      </Grid>
      {canLink ? (
        <FormAccount
          control={control}
          name={at("user_id")}
          label={t("fields.user_id")}
          hint={t("fields.accountHint")}
          current={
            row?.user_id
              ? {
                  id: row.user_id,
                  name: row.name,
                  detail: row.work_email ?? undefined,
                }
              : null
          }
        />
      ) : null}
    </>
  );
}

export function JobFields<T extends FieldValues, TOutput>({
  control,
  prefix,
  job,
  except,
}: PartProps<T, TOutput> & {
  /** The saved job, so that archived choices keep their name. */
  job?: Job;
  /** The employee, who cannot be their own manager. */
  except?: string;
}) {
  const t = useTranslations("hrm");
  const choices = useChoices();
  const at = pathsOf<T>(prefix)<ReturnType<typeof jobValues>>;
  return (
    <Grid>
      <FormOrgUnit
        control={control}
        name={at("legal_entity_id")}
        kind="legal-entities"
        current={job?.legal_entity}
        label={t("fields.legal_entity_id")}
        required
      />
      <FormOrgUnit
        control={control}
        name={at("branch_id")}
        kind="branches"
        current={job?.branch}
        label={t("fields.branch_id")}
        required
      />
      <FormOrgUnit
        control={control}
        name={at("department_id")}
        kind="departments"
        current={job?.department}
        label={t("fields.department_id")}
        required
      />
      <FormOrgUnit
        control={control}
        name={at("designation_id")}
        kind="designations"
        current={job?.designation}
        label={t("fields.designation_id")}
        required
      />
      <FormSelect
        control={control}
        name={at("employment_type")}
        label={t("fields.employment_type")}
        options={choices("types", EMPLOYMENT_TYPES)}
        required
      />
      <FormEmployee
        control={control}
        name={at("manager_employee_id")}
        current={job?.manager && toPerson(job.manager)}
        except={except}
        label={t("fields.manager_employee_id")}
      />
      <FormOrgUnit
        control={control}
        name={at("grade_id")}
        kind="grades"
        current={job?.grade}
        label={t("fields.grade_id")}
      />
      <FormOrgUnit
        control={control}
        name={at("cost_centre_id")}
        kind="cost-centres"
        current={job?.cost_centre}
        label={t("fields.cost_centre_id")}
      />
    </Grid>
  );
}

export function ReachFields<T extends FieldValues, TOutput>({
  control,
}: PartProps<T, TOutput>) {
  const t = useTranslations("hrm");
  const at = pathsOf<T>()<ReturnType<typeof reachValues>>;
  return (
    <>
      <Grid>
        <FormInput
          control={control}
          name={at("work_email")}
          label={t("fields.work_email")}
          type="email"
          autoComplete="off"
        />
        <FormInput
          control={control}
          name={at("personal_email")}
          label={t("fields.personal_email")}
          type="email"
          autoComplete="off"
        />
        <FormPhone
          control={control}
          name={at("phone")}
          label={t("fields.phone")}
        />
        <FormPhone
          control={control}
          name={at("alternate_phone")}
          label={t("fields.alternate_phone")}
        />
      </Grid>
      <AddressFields
        control={control}
        name="present_address"
        legend={t("address.present")}
      />
      <AddressFields
        control={control}
        name="permanent_address"
        legend={t("address.permanent")}
      />
    </>
  );
}

export function ContactFields<T extends FieldValues, TOutput>({
  control,
  prefix,
  isOptional = false,
}: PartProps<T, TOutput> & { isOptional?: boolean }) {
  const t = useTranslations("hrm.fields");
  const at = pathsOf<T>(prefix)<ReturnType<typeof contactValues>>;
  return (
    <Grid>
      <FormInput
        control={control}
        name={at("name")}
        label={t("contactName")}
        autoComplete="off"
        required={!isOptional}
      />
      <FormInput
        control={control}
        name={at("relation")}
        label={t("relation")}
        autoComplete="off"
        required={!isOptional}
      />
      <FormPhone
        control={control}
        name={at("phone")}
        label={t("contactPhone")}
        required={!isOptional}
      />
      <FormInput
        control={control}
        name={at("address")}
        label={t("contactAddress")}
        autoComplete="off"
      />
    </Grid>
  );
}

/** The company's own fields, in their order. */
export function CustomFields<T extends FieldValues, TOutput>({
  control,
  prefix,
  fields,
}: PartProps<T, TOutput> & { fields: CustomField[] }) {
  const t = useTranslations("hrm");
  const at = pathsOf<T>(prefix)<ReturnType<typeof customValues>>;
  return (
    <Grid>
      {fields.filter(isInUse).map((field) => {
        const props = {
          control,
          name: at(field.key),
          label: field.label,
          hint: field.section || undefined,
          required: field.required,
        };
        if (field.type === "date") {
          return <FormDatePicker key={field.id} {...props} />;
        }
        if (field.type === "select" || field.type === "boolean") {
          const options =
            field.type === "boolean"
              ? [
                  { value: "true", label: t("employee.yes") },
                  { value: "false", label: t("employee.no") },
                ]
              : field.options.map((option) => ({
                  value: option,
                  label: option,
                }));
          return (
            <FormSelect
              key={field.id}
              {...props}
              options={options}
              emptyLabel={field.required ? undefined : t("none")}
            />
          );
        }
        return (
          <FormInput
            key={field.id}
            {...props}
            inputMode={field.type === "number" ? "decimal" : undefined}
            autoComplete="off"
          />
        );
      })}
    </Grid>
  );
}
