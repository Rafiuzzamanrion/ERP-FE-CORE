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
  /** Adds a first choice that means nothing at all, and gives "". */
  emptyLabel?: string;
}

/** Radix keeps "" for itself. */
const NOTHING = "__nothing";

export function FormSelect<T extends FieldValues, TOutput = T>({
  options,
  placeholder,
  emptyLabel,
  ...field
}: FormSelectProps<T, TOutput>) {
  return (
    <FormField {...field}>
      {({ value, onChange, onBlur, ref, name }, { disabled, ...control }) => (
        <Select
          name={name}
          value={value || (emptyLabel ? NOTHING : "")}
          onValueChange={(next) => onChange(next === NOTHING ? "" : next)}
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
            {emptyLabel ? (
              <SelectItem value={NOTHING}>{emptyLabel}</SelectItem>
            ) : null}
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
