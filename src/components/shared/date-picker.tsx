"use client";

import { useTranslations } from "next-intl";
import { useState, type ComponentProps } from "react";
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

interface DatePickerProps extends Omit<
  ComponentProps<typeof Button>,
  "value" | "onChange" | "role" | "children"
> {
  /** A calendar date as the API writes it: "2026-12-22", or "". */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

/** Choosing the chosen day again clears it. In a form, use FormDatePicker. */
export function DatePicker({
  value,
  onChange,
  placeholder,
  className,
  ...props
}: DatePickerProps) {
  const t = useTranslations("common");
  const [isOpen, setIsOpen] = useState(false);
  const selected = value ? fromApiDate(value) : undefined;
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          {...props}
          // A plain button may not be marked as required or invalid.
          role="combobox"
          aria-expanded={isOpen}
          variant="outline"
          className={cn(
            "justify-between border-input bg-transparent font-normal",
            !value && "text-muted-foreground",
            className
          )}
        >
          {value ? formatCalendarDate(value) : (placeholder ?? t("pickDate"))}
          <LuCalendar aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          captionLayout="dropdown"
          // The dropdown ends with this year otherwise.
          endMonth={new Date(new Date().getFullYear() + 20, 11)}
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => {
            onChange(date ? toApiDate(date) : "");
            setIsOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
