"use client";

import type { FieldValues } from "react-hook-form";

import { Switch } from "@/components/ui/switch";

import { FormField, type FormFieldProps } from "./form-field";

export function FormSwitch<T extends FieldValues, TOutput = T>(
  field: FormFieldProps<T, TOutput>
) {
  return (
    <FormField {...field} isInline>
      {({ value, onChange, ...props }, control) => (
        <Switch
          {...props}
          {...control}
          checked={Boolean(value)}
          onCheckedChange={onChange}
        />
      )}
    </FormField>
  );
}
