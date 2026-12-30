"use client";

import { useTranslations } from "next-intl";
import type { FieldValues } from "react-hook-form";

import { FormCombobox } from "@/components/shared/form/form-combobox";
import type { FormFieldProps } from "@/components/shared/form/form-field";

import { useOrgOptions } from "../hooks/use-org-options";
import type { OrgKind, Ref } from "../types/hrm.types";

interface FormOrgUnitProps<
  T extends FieldValues,
  TOutput,
> extends FormFieldProps<T, TOutput> {
  kind: OrgKind;
  /** The saved choice, which may be archived by now. */
  current?: Ref | null;
  /** A record that cannot be chosen, such as the department itself. */
  except?: string;
}

/** Chooses a branch, a department, and so on. Its value is the id. */
export function FormOrgUnit<T extends FieldValues, TOutput = T>({
  kind,
  current,
  except,
  ...field
}: FormOrgUnitProps<T, TOutput>) {
  const t = useTranslations("hrm");
  const options = useOrgOptions(kind, current);
  return (
    <FormCombobox
      {...field}
      options={options.filter(({ value }) => value !== except)}
      placeholder={t("choose")}
      emptyLabel={field.required ? undefined : t("none")}
    />
  );
}
