"use client";

import { useTranslations } from "next-intl";
import { useId, type ReactNode } from "react";
import {
  Controller,
  type Control,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";

/** What every Form component takes. */
export interface FormFieldProps<T extends FieldValues, TOutput = T> {
  control: Control<T, unknown, TOutput>;
  name: FieldPath<T>;
  label: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

interface ControlProps {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
  "aria-required": boolean | undefined;
  disabled: boolean | undefined;
}

interface FormFieldBaseProps<
  T extends FieldValues,
  TOutput,
> extends FormFieldProps<T, TOutput> {
  /** Beside the label, as checkboxes and switches are. */
  isInline?: boolean;
  children: (
    field: ControllerRenderProps<T, FieldPath<T>>,
    control: ControlProps
  ) => ReactNode;
}

/** Label, hint and error around one control, linked for screen readers. */
export function FormField<T extends FieldValues, TOutput = T>({
  control,
  name,
  label,
  hint,
  required,
  disabled,
  className,
  isInline = false,
  children,
}: FormFieldBaseProps<T, TOutput>) {
  const t = useTranslations("common");
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState: { error, invalid } }) => {
        const describedBy = [hint && hintId, invalid && errorId]
          .filter(Boolean)
          .join(" ");
        const element = children(field, {
          id,
          disabled,
          "aria-invalid": invalid,
          "aria-describedby": describedBy || undefined,
          "aria-required": required,
        });
        const labelNode = (
          <FieldLabel htmlFor={id}>
            <span>
              {label}
              {required ? (
                <>
                  <span aria-hidden className="text-destructive">
                    {" *"}
                  </span>
                  <span className="sr-only"> ({t("required")})</span>
                </>
              ) : null}
            </span>
          </FieldLabel>
        );
        const notes = (
          <>
            {hint ? (
              <FieldDescription id={hintId}>{hint}</FieldDescription>
            ) : null}
            {error ? (
              <FieldError id={errorId}>{error.message}</FieldError>
            ) : null}
          </>
        );
        return (
          <Field
            data-invalid={invalid}
            data-disabled={disabled}
            orientation={isInline ? "horizontal" : "vertical"}
            className={className}
          >
            {isInline ? (
              <>
                {element}
                <FieldContent>
                  {labelNode}
                  {notes}
                </FieldContent>
              </>
            ) : (
              <>
                {labelNode}
                {element}
                {notes}
              </>
            )}
          </Field>
        );
      }}
    />
  );
}
