"use client";

import type { FieldValues } from "react-hook-form";

import { timezones } from "@/lib/date";

import { FormCombobox } from "./form-combobox";
import type { FormFieldProps } from "./form-field";

export function FormTimezone<T extends FieldValues, TOutput = T>(
  field: FormFieldProps<T, TOutput>
) {
  return <FormCombobox {...field} options={timezones()} />;
}
