"use client";

import type { FieldValues } from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";

import { FormField, type FormFieldProps } from "./form-field";

export function FormCheckbox<T extends FieldValues, TOutput = T>(
  field: FormFieldProps<T, TOutput>
) {
  return (
    <FormField {...field} isInline>
      {({ value, onChange, ...props }, control) => (
        <Checkbox
          {...props}
          {...control}
          checked={Boolean(value)}
          onCheckedChange={(checked) => onChange(checked === true)}
        />
      )}
    </FormField>
  );
}
