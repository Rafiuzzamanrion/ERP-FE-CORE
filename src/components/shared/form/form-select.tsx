"use client";

import type { FieldValues } from "react-hook-form";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { FormField, type FormFieldProps } from "./form-field";

interface FormSelectProps<
  T extends FieldValues,
  TOutput,
> extends FormFieldProps<T, TOutput> {
  options: { value: string; label: string }[];
  placeholder?: string;
}

export function FormSelect<T extends FieldValues, TOutput = T>({
  options,
  placeholder,
  ...field
}: FormSelectProps<T, TOutput>) {
  return (
    <FormField {...field}>
      {({ value, onChange, onBlur, ref, name }, { disabled, ...control }) => (
        <Select
          name={name}
          value={value ?? ""}
          onValueChange={onChange}
          disabled={disabled}
        >
          <SelectTrigger
            ref={ref}
            onBlur={onBlur}
            className="w-full"
            {...control}
          >
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
