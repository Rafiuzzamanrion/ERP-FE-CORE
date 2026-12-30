"use client";

import { useTranslations } from "next-intl";
import type { FieldPath, FieldValues } from "react-hook-form";

import type { FormFieldProps } from "@/components/shared/form/form-field";
import { FormInput } from "@/components/shared/form/form-input";
import { FieldLegend, FieldSet } from "@/components/ui/field";

import type { Address } from "../types/hrm.types";

const LINES = ["line", "area", "upazila", "district", "postcode"] as const;

interface AddressFieldsProps<T extends FieldValues, TOutput> extends Pick<
  FormFieldProps<T, TOutput>,
  "control"
> {
  legend: string;
  /** Where the address is in the form, such as "present_address". */
  name: string;
}

export function AddressFields<T extends FieldValues, TOutput = T>({
  control,
  legend,
  name,
}: AddressFieldsProps<T, TOutput>) {
  const t = useTranslations("hrm.address");
  return (
    <FieldSet>
      <FieldLegend variant="label">{legend}</FieldLegend>
      <div className="grid gap-4 sm:grid-cols-2">
        {LINES.map((line) => (
          <FormInput
            key={line}
            control={control}
            name={`${name}.${line}` as FieldPath<T>}
            label={t(line)}
            autoComplete="off"
            className={line === "line" ? "sm:col-span-2" : undefined}
          />
        ))}
      </div>
    </FieldSet>
  );
}

/** One line of text. Empty when there is no address. */
export const addressText = (address: Address | null | undefined) =>
  address
    ? LINES.map((line) => address[line])
        .filter(Boolean)
        .join(", ")
    : "";
