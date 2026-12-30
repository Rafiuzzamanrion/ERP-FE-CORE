"use client";

import { useTranslations } from "next-intl";
import {
  useEffect,
  useEffectEvent,
  useState,
  type ComponentProps,
} from "react";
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

import { AvatarWithName } from "./avatar-with-name";

export interface PickablePerson {
  id: string;
  name: string;
  /** Tells two people with one name apart, such as the employee code. */
  detail?: string;
  imageUrl?: string | null;
}

interface EmployeePickerProps extends Omit<
  ComponentProps<typeof Button>,
  "value" | "onChange" | "role" | "children"
> {
  value: PickablePerson | null;
  onChange: (person: PickablePerson | null) => void;
  /** What the server found. */
  people: PickablePerson[];
  /** Called with what to look for a moment after the person stops typing. */
  onSearch: (text: string) => void;
  searchLabel: string;
  isLoading?: boolean;
  /** Without it the choice cannot be cleared. */
  isOptional?: boolean;
}

/** Chooses one person from a list that is too long to load. In a form, wrap it. */
export function EmployeePicker({
  value,
  onChange,
  people,
  onSearch,
  searchLabel,
  isLoading = false,
  isOptional = true,
  className,
  ...props
}: EmployeePickerProps) {
  const t = useTranslations("picker");
  const tc = useTranslations("common");
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState("");

  const search = useEffectEvent(() => onSearch(text.trim()));
  useEffect(() => {
    const timer = setTimeout(search, 300);
    return () => clearTimeout(timer);
  }, [text]);

  const pick = (person: PickablePerson | null) => {
    onChange(person);
    setIsOpen(false);
    setText("");
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          {...props}
          role="combobox"
          aria-expanded={isOpen}
          variant="field"
          data-placeholder={value ? undefined : ""}
          className={cn("w-full", className)}
        >
          <span className="truncate">
            {value
              ? [value.name, value.detail].filter(Boolean).join(" · ")
              : t("nobody")}
          </span>
          <LuChevronsUpDown aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-64 p-0"
      >
        <Command shouldFilter={false}>
          <CommandInput
            value={text}
            onValueChange={setText}
            placeholder={searchLabel}
          />
          <CommandList aria-label={searchLabel} aria-busy={isLoading}>
            <CommandEmpty>
              {isLoading ? tc("loading") : tc("noMatches")}
            </CommandEmpty>
            <CommandGroup>
              {isOptional && !text ? (
                <CommandItem value="__nobody" onSelect={() => pick(null)}>
                  <LuCheck
                    aria-hidden
                    className={cn(value !== null && "invisible")}
                  />
                  {t("nobody")}
                </CommandItem>
              ) : null}
              {people.map((person) => (
                <CommandItem
                  key={person.id}
                  value={person.id}
                  data-checked={person.id === value?.id}
                  className="h-auto py-1.5"
                  onSelect={() => pick(person)}
                >
                  <LuCheck
                    aria-hidden
                    className={cn(person.id !== value?.id && "invisible")}
                  />
                  <AvatarWithName
                    name={person.name}
                    detail={person.detail}
                    imageUrl={person.imageUrl ?? undefined}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
