"use client";

import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useState } from "react";
import { LuSearch, LuX } from "react-icons/lu";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

interface SearchInputProps {
  value: string;
  /** Called a moment after the person stops typing. */
  onSearch: (value: string) => void;
  label?: string;
  delay?: number;
  className?: string;
}

export function SearchInput({
  value,
  onSearch,
  label,
  delay = 300,
  className,
}: SearchInputProps) {
  const t = useTranslations("common");
  const [text, setText] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  const name = label ?? t("search");

  // The value changed from outside: the back button, or "clear filters".
  if (value !== lastValue) {
    setLastValue(value);
    setText(value);
  }

  const search = useEffectEvent(() => {
    if (text !== value) onSearch(text);
  });
  useEffect(() => {
    const timer = setTimeout(search, delay);
    return () => clearTimeout(timer);
  }, [text, delay]);

  return (
    <InputGroup className={className}>
      <InputGroupAddon>
        <LuSearch aria-hidden />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        value={text}
        aria-label={name}
        placeholder={name}
        onChange={(event) => setText(event.target.value)}
        className="[&::-webkit-search-cancel-button]:hidden"
      />
      {text ? (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label={t("clearSearch")}
            onClick={() => {
              setText("");
              onSearch("");
            }}
          >
            <LuX />
          </InputGroupButton>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
}
