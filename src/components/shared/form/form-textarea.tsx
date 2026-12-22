"use client";

import type { FieldValues } from "react-hook-form";

import { Textarea } from "@/components/ui/textarea";

import { FormField, type FormFieldProps } from "./form-field";

interface FormTextareaProps<
  T extends FieldValues,
  TOutput,
> extends FormFieldProps<T, TOutput> {
  rows?: number;
  placeholder?: string;
}

export function FormTextarea<T extends FieldValues, TOutput = T>({
  rows = 4,
  placeholder,
  ...field
}: FormTextareaProps<T, TOutput>) {
  return (
    <FormField {...field}>
      {(props, control) => (
        <Textarea
          {...props}
          {...control}
          rows={rows}
          placeholder={placeholder}
        />
      )}
    </FormField>
  );
}
