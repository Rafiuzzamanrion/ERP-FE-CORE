"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { FieldValues } from "react-hook-form";
import { LuCalendar } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { formatCalendarDate, fromApiDate, toApiDate } from "@/lib/date";
import { cn } from "@/lib/utils";

import { FormField, type FormFieldProps } from "./form-field";

/** The value is a calendar date as the API writes it: "2026-12-22", or "". */
export function FormDatePicker<T extends FieldValues, TOutput = T>(
  field: FormFieldProps<T, TOutput>
) {
  const t = useTranslations("common");
  const [isOpen, setIsOpen] = useState(false);
  return (
    <FormField {...field}>
      {({ value, onChange, onBlur, ref }, control) => (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button
              {...control}
              // A plain button may not be marked as required or invalid.
              role="combobox"
              aria-expanded={isOpen}
              ref={ref}
              onBlur={onBlur}
              variant="outline"
              className={cn(
                "w-full justify-between border-input bg-transparent font-normal",
                !value && "text-muted-foreground"
              )}
            >
              {value ? formatCalendarDate(value) : t("pickDate")}
              <LuCalendar aria-hidden />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              captionLayout="dropdown"
              selected={value ? fromApiDate(value) : undefined}
              defaultMonth={value ? fromApiDate(value) : undefined}
              onSelect={(date) => {
                onChange(date ? toApiDate(date) : "");
                setIsOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
      )}
    </FormField>
  );
}
