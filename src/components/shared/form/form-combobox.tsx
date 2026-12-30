"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { FieldValues } from "react-hook-form";
import { LuCheck, LuChevronsUpDown } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import { FormField, type FormFieldProps } from "./form-field";

interface FormComboboxProps<
  T extends FieldValues,
  TOutput,
> extends FormFieldProps<T, TOutput> {
  options: { value: string; label: string }[];
  placeholder?: string;
  /** Adds a first choice that means nothing at all, and gives "". */
  emptyLabel?: string;
}

/** For a list that is too long to scroll through. Otherwise use FormSelect. */
export function FormCombobox<T extends FieldValues, TOutput = T>({
  options: ownOptions,
  placeholder,
  emptyLabel,
  ...field
}: FormComboboxProps<T, TOutput>) {
  const t = useTranslations("common");
  const [isOpen, setIsOpen] = useState(false);
  const options = emptyLabel
    ? [{ value: "", label: emptyLabel }, ...ownOptions]
    : ownOptions;
  return (
    <FormField {...field}>
      {({ value, onChange, onBlur, ref }, control) => (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <PopoverTrigger asChild>
            <Button
              {...control}
              ref={ref}
              onBlur={onBlur}
              role="combobox"
              aria-expanded={isOpen}
              variant="field"
              data-placeholder={value ? undefined : ""}
              className="w-full"
            >
              <span className="truncate">
                {options.find((option) => option.value === value)?.label ||
                  value ||
                  placeholder}
              </span>
              <LuChevronsUpDown aria-hidden />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-(--radix-popover-trigger-width) p-0"
          >
            <Command>
              <CommandInput placeholder={t("search")} />
              <CommandList aria-label={field.label}>
                <CommandEmpty>{t("noMatches")}</CommandEmpty>
                <CommandGroup>
                  {options.map((option) => (
                    <CommandItem
                      key={option.value}
                      value={option.label}
                      data-checked={option.value === value}
                      onSelect={() => {
                        onChange(option.value);
                        setIsOpen(false);
                      }}
                    >
                      <LuCheck
                        aria-hidden
                        className={cn(option.value !== value && "invisible")}
                      />
                      {option.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      )}
    </FormField>
  );
}
