"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { LuCheck, LuCopy } from "react-icons/lu";

import { toast } from "@/lib/toast";

import { IconButton } from "./icon-button";

interface CopyButtonProps {
  value: string;
  className?: string;
}

export function CopyButton({ value, className }: CopyButtonProps) {
  const t = useTranslations();
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [isCopied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setIsCopied(true);
    } catch {
      toast.error(t("errors.UNKNOWN"));
    }
  };

  return (
    <IconButton
      label={isCopied ? t("common.copied") : t("common.copy")}
      onClick={copy}
      className={className}
    >
      {isCopied ? <LuCheck /> : <LuCopy />}
    </IconButton>
  );
}
