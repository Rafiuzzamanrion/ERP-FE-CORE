"use client";

import type { FieldValues } from "react-hook-form";

import { DatePicker } from "../date-picker";
import { FormField, type FormFieldProps } from "./form-field";

/** The value is a calendar date as the API writes it: "2026-12-22", or "". */
export function FormDatePicker<T extends FieldValues, TOutput = T>(
  field: FormFieldProps<T, TOutput>
) {
  return (
    <FormField {...field}>
      {({ value, onChange, onBlur, ref }, control) => (
        <DatePicker
          {...control}
          ref={ref}
          onBlur={onBlur}
          value={value ?? ""}
          onChange={onChange}
          className="w-full"
        />
      )}
    </FormField>
  );
}
