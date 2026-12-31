"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { FieldValues } from "react-hook-form";

import type { PickablePerson } from "@/components/shared/employee-picker";
import {
  FormPerson,
  type PersonChoiceProps,
} from "@/components/shared/form/form-person";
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

/** Chooses a manager or a head of department. Its value is the employee's id. */
export function FormEmployee<T extends FieldValues, TOutput = T>(
  props: PersonChoiceProps<T, TOutput>
) {
  const t = useTranslations("hrm.fields");
  const [search, setSearch] = useState("");
  const { data, isFetching } = useListEmployeesQuery({
    limit: LIMIT,
    search: search || undefined,
  });
  return (
    <FormPerson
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
  props: PersonChoiceProps<T, TOutput>
) {
  const t = useTranslations("hrm.fields");
  const [search, setSearch] = useState("");
  const { data, isFetching } = useListUsersQuery({
    limit: LIMIT,
    search: search || undefined,
  });
  return (
    <FormPerson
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
