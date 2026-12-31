"use client";

import { useState } from "react";
import type { FieldValues } from "react-hook-form";

import { EmployeePicker, type PickablePerson } from "../employee-picker";
import { FormField, type FormFieldProps } from "./form-field";

export interface PersonChoiceProps<
  T extends FieldValues,
  TOutput,
> extends FormFieldProps<T, TOutput> {
  /** The saved choice: the form only holds the id. */
  current?: PickablePerson | null;
  /** The id of somebody who cannot be chosen. */
  except?: string;
}

interface FormPersonProps<
  T extends FieldValues,
  TOutput,
> extends PersonChoiceProps<T, TOutput> {
  people: PickablePerson[];
  isLoading: boolean;
  onSearch: (text: string) => void;
  searchLabel: string;
}

/** Chooses one person, whom the server looks for. Its value is their id. */
export function FormPerson<T extends FieldValues, TOutput>({
  current,
  except,
  people,
  isLoading,
  onSearch,
  searchLabel,
  ...field
}: FormPersonProps<T, TOutput>) {
  const [picked, setPicked] = useState(current ?? null);
  return (
    <FormField {...field}>
      {({ value, onChange, onBlur, ref }, control) => (
        <EmployeePicker
          {...control}
          ref={ref}
          onBlur={onBlur}
          value={value && picked?.id === value ? picked : null}
          onChange={(person) => {
            setPicked(person);
            onChange(person?.id ?? "");
          }}
          people={people.filter(({ id }) => id !== except)}
          isLoading={isLoading}
          onSearch={onSearch}
          searchLabel={searchLabel}
          isOptional={!field.required}
        />
      )}
    </FormField>
  );
}
