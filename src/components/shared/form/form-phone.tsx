"use client";

import type { FieldValues } from "react-hook-form";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { DIAL_CODE } from "@/lib/phone";

import { FormField, type FormFieldProps } from "./form-field";

/** Numbers are Bangladeshi unless they start with another country code. */
export function FormPhone<T extends FieldValues, TOutput = T>(
  field: FormFieldProps<T, TOutput>
) {
  return (
    <FormField {...field}>
      {(props, control) => {
        const hasOwnCode = String(props.value ?? "")
          .trim()
          .startsWith("+");
        return (
          <InputGroup>
            {hasOwnCode ? null : (
              <InputGroupAddon>
                <InputGroupText>{DIAL_CODE}</InputGroupText>
              </InputGroupAddon>
            )}
            <InputGroupInput
              {...props}
              {...control}
              type="tel"
              autoComplete="tel"
              placeholder="1712 345678"
            />
          </InputGroup>
        );
      }}
    </FormField>
  );
}
