"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import type { FieldValues } from "react-hook-form";

import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

import { FormField, type FormFieldProps } from "./form-field";

const SLOTS = [0, 1, 2, 3, 4, 5];

interface FormCodeProps<T extends FieldValues, TOutput> extends FormFieldProps<
  T,
  TOutput
> {
  onComplete?: () => void;
  /** Off when the code is not the first thing on the page. */
  autoFocus?: boolean;
}

/** The 6 digits that we send by email. */
export function FormCode<T extends FieldValues, TOutput = T>({
  onComplete,
  autoFocus = true,
  ...field
}: FormCodeProps<T, TOutput>) {
  return (
    <FormField {...field}>
      {(props, control) => (
        <InputOTP
          {...props}
          {...control}
          autoFocus={autoFocus}
          // It would make the field wider than a phone, and there is room beside it.
          pushPasswordManagerStrategy="none"
          maxLength={SLOTS.length}
          pattern={REGEXP_ONLY_DIGITS}
          onComplete={onComplete}
        >
          <InputOTPGroup>
            {SLOTS.map((index) => (
              <InputOTPSlot
                key={index}
                index={index}
                aria-invalid={control["aria-invalid"]}
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
      )}
    </FormField>
  );
}
