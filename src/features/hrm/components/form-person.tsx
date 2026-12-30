"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { FieldValues } from "react-hook-form";

import {
  EmployeePicker,
  type PickablePerson,
} from "@/components/shared/employee-picker";
import {
  FormField,
  type FormFieldProps,
} from "@/components/shared/form/form-field";
import { useListUsersQuery } from "@/features/users/users.api";

import { useListEmployeesQuery } from "../hrm.api";
import type { PersonRef } from "../types/hrm.types";

const LIMIT = 20;

/** An employee as the picker shows them. */
export const toPerson = (person: PersonRef): PickablePerson => ({
  id: person.id,
  name: person.name,
  detail: person.employee_code,
  imageUrl: person.photo_url,
});

interface FormPersonProps<
  T extends FieldValues,
  TOutput,
> extends FormFieldProps<T, TOutput> {
  /** The saved choice: the form only holds the id. */
  current?: PickablePerson | null;
  /** The id of somebody who cannot be chosen. */
  except?: string;
}

interface PersonFieldProps<
  T extends FieldValues,
  TOutput,
> extends FormPersonProps<T, TOutput> {
  people: PickablePerson[];
  isLoading: boolean;
  onSearch: (text: string) => void;
  searchLabel: string;
}

function PersonField<T extends FieldValues, TOutput>({
  current,
  except,
  people,
  isLoading,
  onSearch,
  searchLabel,
  ...field
}: PersonFieldProps<T, TOutput>) {
  const [picked, setPicked] = useState(current ?? null);
  return (
    <FormField {...field}>
      {({ value, onChange, onBlur, ref }, control) => (
        <EmployeePicker
          {...control}
          ref={ref}
          onBlur={onBlur}
          value={value && picked?.id === value ? picked : null}
          onChange={(person) => {
            setPicked(person);
            onChange(person?.id ?? "");
          }}
          people={people.filter(({ id }) => id !== except)}
          isLoading={isLoading}
          onSearch={onSearch}
          searchLabel={searchLabel}
          isOptional={!field.required}
        />
      )}
    </FormField>
  );
}

/** Chooses a manager or a head of department. Its value is the employee's id. */
export function FormEmployee<T extends FieldValues, TOutput = T>(
  props: FormPersonProps<T, TOutput>
) {
  const t = useTranslations("hrm.fields");
  const [search, setSearch] = useState("");
  const { data, isFetching } = useListEmployeesQuery({
    limit: LIMIT,
    search: search || undefined,
  });
  return (
    <PersonField
      {...props}
      people={data?.data.map(toPerson) ?? []}
      isLoading={isFetching}
      onSearch={setSearch}
      searchLabel={t("searchEmployees")}
    />
  );
}

/** Chooses the account of an employee. Its value is the user's id. */
export function FormAccount<T extends FieldValues, TOutput = T>(
  props: FormPersonProps<T, TOutput>
) {
  const t = useTranslations("hrm.fields");
  const [search, setSearch] = useState("");
  const { data, isFetching } = useListUsersQuery({
    limit: LIMIT,
    search: search || undefined,
  });
  return (
    <PersonField
      {...props}
      people={
        data?.data.map((user) => ({
          id: user.user_id,
          name: user.name,
          detail: user.email,
          imageUrl: user.avatar_url,
        })) ?? []
      }
      isLoading={isFetching}
      onSearch={setSearch}
      searchLabel={t("searchUsers")}
    />
  );
}
