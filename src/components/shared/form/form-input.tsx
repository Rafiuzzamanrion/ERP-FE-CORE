"use client";

import { useTranslations } from "next-intl";
import { useState, type ComponentProps } from "react";
import type { FieldValues } from "react-hook-form";
import { LuEye, LuEyeOff } from "react-icons/lu";

import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

import { FormField, type FormFieldProps } from "./form-field";

type FormInputProps<T extends FieldValues, TOutput> = FormFieldProps<
  T,
  TOutput
> &
  Pick<
    ComponentProps<typeof Input>,
    "autoComplete" | "autoFocus" | "inputMode" | "placeholder" | "maxLength"
  > & { type?: "text" | "email" | "password" | "number" | "url" };

export function FormInput<T extends FieldValues, TOutput = T>({
  type = "text",
  autoComplete,
  autoFocus,
  inputMode,
  placeholder,
  maxLength,
  ...field
}: FormInputProps<T, TOutput>) {
  const t = useTranslations("common");
  const [isShown, setIsShown] = useState(false);
  const input = { autoComplete, autoFocus, inputMode, placeholder, maxLength };

  return (
    <FormField {...field}>
      {(props, control) =>
        type === "password" ? (
          <InputGroup>
            <InputGroupInput
              {...input}
              {...props}
              {...control}
              type={isShown ? "text" : "password"}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label={isShown ? t("hidePassword") : t("showPassword")}
                onClick={() => setIsShown((shown) => !shown)}
              >
                {isShown ? <LuEyeOff /> : <LuEye />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        ) : (
          <Input {...input} {...props} {...control} type={type} />
        )
      }
    </FormField>
  );
}
