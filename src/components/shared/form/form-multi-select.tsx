"use client";

import { useTranslations } from "next-intl";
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

interface FormMultiSelectProps<
  T extends FieldValues,
  TOutput,
> extends FormFieldProps<T, TOutput> {
  options: { value: string; label: string }[];
  /** What it means to choose nothing, such as "All branches". */
  emptyLabel?: string;
}

/** Several choices from a long list. Its value is a list of ids. For a few choices that
 * should all be in view, use FormCheckboxGroup. */
export function FormMultiSelect<T extends FieldValues, TOutput = T>({
  options,
  emptyLabel,
  ...field
}: FormMultiSelectProps<T, TOutput>) {
  const t = useTranslations("common");
  return (
    <FormField {...field}>
      {({ value, onChange, onBlur, ref }, control) => {
        const chosen: string[] = value ?? [];
        const names = options.filter((option) => chosen.includes(option.value));
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                {...control}
                ref={ref}
                onBlur={onBlur}
                role="combobox"
                variant="field"
                data-placeholder={names.length ? undefined : ""}
                className="w-full"
              >
                <span className="truncate">
                  {names.map(({ label }) => label).join(", ") || emptyLabel}
                </span>
                <LuChevronsUpDown aria-hidden />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-(--radix-popover-trigger-width) min-w-56 p-0"
            >
              <Command>
                <CommandInput placeholder={t("search")} />
                <CommandList aria-label={field.label} aria-multiselectable>
                  <CommandEmpty>{t("noMatches")}</CommandEmpty>
                  <CommandGroup>
                    {options.map((option) => {
                      const isChosen = chosen.includes(option.value);
                      return (
                        <CommandItem
                          key={option.value}
                          value={option.label}
                          keywords={[option.value]}
                          data-checked={isChosen}
                          onSelect={() =>
                            onChange(
                              isChosen
                                ? chosen.filter((id) => id !== option.value)
                                : [...chosen, option.value]
                            )
                          }
                        >
                          <LuCheck
                            aria-hidden
                            className={cn(!isChosen && "invisible")}
                          />
                          {option.label}
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        );
      }}
    </FormField>
  );
}
