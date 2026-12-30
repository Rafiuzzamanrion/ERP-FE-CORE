"use client";

import { useState, type ComponentProps } from "react";
import type { FieldValues } from "react-hook-form";

import { FileDropzone } from "../upload/file-dropzone";
import { FormError, FormField, type FormFieldProps } from "./form-field";

type FormFileProps<T extends FieldValues, TOutput> = FormFieldProps<
  T,
  TOutput
> &
  Pick<ComponentProps<typeof FileDropzone>, "accept" | "maxSizeMb" | "types">;

/** One file, or null. Why a file is refused is said under the field. */
export function FormFile<T extends FieldValues, TOutput = T>({
  accept,
  maxSizeMb,
  types,
  ...field
}: FormFileProps<T, TOutput>) {
  // Not an error of the form: the refused file never became its value.
  const [refused, setRefused] = useState<string>();
  return (
    <FormField {...field}>
      {({ value, onChange }, control) => (
        <>
          <FileDropzone
            id={control.id}
            describedBy={
              refused ? `${control.id}-refused` : control["aria-describedby"]
            }
            isInvalid={control["aria-invalid"] || Boolean(refused)}
            label={field.label}
            accept={accept}
            maxSizeMb={maxSizeMb}
            types={types}
            disabled={control.disabled}
            value={value ?? null}
            onChange={(file) => {
              setRefused(undefined);
              onChange(file);
            }}
            onReject={setRefused}
          />
          <FormError id={`${control.id}-refused`} message={refused} />
        </>
      )}
    </FormField>
  );
}
