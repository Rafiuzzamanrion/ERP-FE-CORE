"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { FieldValues } from "react-hook-form";

import {
  FormPerson,
  type PersonChoiceProps,
} from "@/components/shared/form/form-person";

import { useListPeopleQuery } from "../approvals.api";

const LIMIT = 20;

/** Chooses somebody with an account in the company. Its value is the user's id. */
export function FormColleague<T extends FieldValues, TOutput = T>(
  props: PersonChoiceProps<T, TOutput>
) {
  const t = useTranslations("approvals.delegation");
  const [search, setSearch] = useState("");
  const { data, isFetching } = useListPeopleQuery({
    limit: LIMIT,
    search: search || undefined,
  });
  return (
    <FormPerson
      {...props}
      people={data?.data ?? []}
      isLoading={isFetching}
      onSearch={setSearch}
      searchLabel={t("searchPeople")}
    />
  );
}
