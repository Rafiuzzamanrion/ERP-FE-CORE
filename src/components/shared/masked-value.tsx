"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Code } from "./code";
import { LoadingButton } from "./loading-button";

interface MaskedValueProps {
  /** What it is, such as "NID", for screen readers. */
  label: string;
  /** As the API sends it: "•••• 1234". */
  value: string | null;
  /**
   * Asks for the whole value. Null means that it did not work, and that the caller has
   * said so. Without this there is no button: the person may not see it.
   */
  onReveal?: () => Promise<string | null>;
  /** Removes the saved value. Ask first. Without this there is no button. */
  onClear?: () => void;
  className?: string;
}

/** A personal number. The whole of it is never kept: each look asks for it again. */
export function MaskedValue({
  label,
  value,
  onReveal,
  onClear,
  className,
}: MaskedValueProps) {
  const t = useTranslations("masked");
  const [whole, setWhole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  if (!value) return "–";

  const toggle = async () => {
    if (whole) {
      setWhole(null);
      return;
    }
    setIsLoading(true);
    try {
      setWhole((await onReveal?.()) ?? null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Code>{whole ?? value}</Code>
      {onReveal ? (
        <LoadingButton
          variant="outline"
          size="xs"
          isLoading={isLoading}
          aria-label={t(whole ? "hideOf" : "showOf", { label })}
          onClick={() => void toggle()}
        >
          {t(whole ? "hide" : "show")}
        </LoadingButton>
      ) : null}
      {onClear ? (
        <Button
          variant="ghost"
          size="xs"
          aria-label={t("clearOf", { label })}
          onClick={onClear}
        >
          {t("clear")}
        </Button>
      ) : null}
    </span>
  );
}
