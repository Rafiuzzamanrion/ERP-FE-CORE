"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { IconType } from "react-icons";
import { LuSearch } from "react-icons/lu";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Kbd } from "@/components/ui/kbd";
import { useIsClient } from "@/hooks/use-is-client";

export interface CommandSection {
  key: string;
  label: string;
  items: {
    key: string;
    label: string;
    icon: IconType;
    /** A number behind the name. */
    count?: number;
    onSelect: () => void;
  }[];
}

const isMac = () => /mac|iphone|ipad/i.test(navigator.userAgent);

/** Opens with a click, or with Ctrl K (⌘K on a Mac). */
export function CommandSearch({ sections }: { sections: CommandSection[] }) {
  const t = useTranslations("shell");
  const [isOpen, setIsOpen] = useState(false);
  const isClient = useIsClient();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k") return;
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setIsOpen((open) => !open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Button
        variant="outline"
        aria-keyshortcuts="Control+K Meta+K"
        aria-haspopup="dialog"
        className="w-9 justify-center gap-2.5 px-0 font-normal text-muted-foreground lg:w-75 lg:justify-start lg:px-3"
        onClick={() => setIsOpen(true)}
      >
        <LuSearch aria-hidden />
        <span className="truncate text-[13px] max-lg:sr-only">
          {t("search")}
        </span>
        <Kbd className="ms-auto hidden border lg:inline-flex" aria-hidden>
          {isClient && isMac() ? "⌘K" : "Ctrl K"}
        </Kbd>
      </Button>
      <CommandDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        title={t("searchTitle")}
        description={t("searchDescription")}
      >
        <CommandInput placeholder={t("search")} />
        <CommandList>
          <CommandEmpty>{t("searchEmpty")}</CommandEmpty>
          {sections.map((section) => (
            <CommandGroup key={section.key} heading={section.label}>
              {section.items.map((item) => (
                <CommandItem
                  key={item.key}
                  value={`${section.label} ${item.label}`}
                  onSelect={() => {
                    setIsOpen(false);
                    item.onSelect();
                  }}
                >
                  <item.icon aria-hidden />
                  {item.label}
                  {item.count ? (
                    <Badge variant="secondary" className="ms-auto tabular-nums">
                      {item.count}
                    </Badge>
                  ) : null}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>
    </>
  );
}
