"use client";

import { useId } from "react";
import { Controller, type FieldValues } from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";

import { FormError, type FormFieldProps } from "./form-field";

export interface CheckboxOption {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
}

interface FormCheckboxGroupProps<
  T extends FieldValues,
  TOutput,
> extends FormFieldProps<T, TOutput> {
  options: CheckboxOption[];
}

/** Several choices from a short list. The value is an array of strings. */
export function FormCheckboxGroup<T extends FieldValues, TOutput = T>({
  control,
  name,
  label,
  hint,
  options,
  disabled,
  className,
}: FormCheckboxGroupProps<T, TOutput>) {
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState: { error } }) => {
        const chosen: string[] = field.value ?? [];
        return (
          <FieldSet className={className} data-invalid={Boolean(error)}>
            <FieldLegend variant="label">{label}</FieldLegend>
            {hint ? <FieldDescription>{hint}</FieldDescription> : null}
            <div className="grid gap-3">
              {options.map((option, index) => {
                const optionId = `${id}-${option.value}`;
                return (
                  <Field
                    key={option.value}
                    orientation="horizontal"
                    data-disabled={disabled || option.disabled}
                  >
                    <Checkbox
                      id={optionId}
                      ref={index === 0 ? field.ref : undefined}
                      disabled={disabled || option.disabled}
                      aria-invalid={Boolean(error)}
                      aria-describedby={
                        option.hint ? `${optionId}-hint` : undefined
                      }
                      checked={chosen.includes(option.value)}
                      onBlur={field.onBlur}
                      onCheckedChange={(checked) =>
                        field.onChange(
                          checked === true
                            ? [...chosen, option.value]
                            : chosen.filter((value) => value !== option.value)
                        )
                      }
                    />
                    <FieldContent>
                      <FieldLabel htmlFor={optionId}>{option.label}</FieldLabel>
                      {option.hint ? (
                        <FieldDescription id={`${optionId}-hint`}>
                          {option.hint}
                        </FieldDescription>
                      ) : null}
                    </FieldContent>
                  </Field>
                );
              })}
            </div>
            <FormError message={error?.message} />
          </FieldSet>
        );
      }}
    />
  );
}
