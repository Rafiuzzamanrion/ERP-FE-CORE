"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import {
  ErrorCode,
  useDropzone,
  type Accept,
  type FileRejection,
} from "react-dropzone";
import { LuFile, LuUpload, LuX } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";

import { IconButton } from "../icon-button";

interface FileDropzoneProps {
  value: File | null;
  onChange: (file: File | null) => void;
  /** Names the field for screen readers. */
  label: string;
  accept?: Accept;
  maxSizeMb?: number;
  /** From 0 to 100 while the file is being sent. */
  progress?: number;
  disabled?: boolean;
  className?: string;
}

function Preview({ file }: { file: File }) {
  const url = useMemo(
    () => (file.type.startsWith("image/") ? URL.createObjectURL(file) : null),
    [file]
  );
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url]
  );
  return url ? (
    <Image
      src={url}
      alt=""
      width={48}
      height={48}
      unoptimized
      className="size-12 rounded-md object-cover"
    />
  ) : (
    <LuFile className="size-8 text-muted-foreground" aria-hidden />
  );
}

export function FileDropzone({
  value,
  onChange,
  label,
  accept = { "image/*": [] },
  maxSizeMb = 5,
  progress,
  disabled = false,
  className,
}: FileDropzoneProps) {
  const t = useTranslations("upload");
  const isUploading = progress !== undefined;

  const explain = ([rejection]: FileRejection[]) => {
    const code = rejection?.errors[0]?.code;
    if (code === ErrorCode.FileTooLarge) {
      toast.error(t("tooLarge", { size: maxSizeMb }));
    } else if (code === ErrorCode.FileInvalidType) {
      toast.error(t("wrongType"));
    } else {
      toast.error(t("failed"));
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept,
    maxSize: maxSizeMb * 1024 * 1024,
    multiple: false,
    disabled: disabled || isUploading,
    // The button inside takes the keyboard. Its click reaches the whole area.
    noKeyboard: true,
    onDropAccepted: ([file]) => onChange(file ?? null),
    onDropRejected: explain,
  });

  if (value) {
    return (
      <div
        className={cn(
          "flex items-center gap-3 rounded-lg border p-3",
          className
        )}
      >
        <Preview key={`${value.name}-${value.lastModified}`} file={value} />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-sm font-medium">{value.name}</p>
          {isUploading ? (
            <Progress
              value={progress}
              aria-label={t("uploading", { progress })}
            />
          ) : null}
        </div>
        <IconButton
          label={t("remove")}
          disabled={disabled || isUploading}
          onClick={() => onChange(null)}
        >
          <LuX />
        </IconButton>
      </div>
    );
  }

  return (
    <div
      {...getRootProps({
        className: cn(
          "flex flex-col items-center gap-2 rounded-xl border border-dashed border-input p-6 text-center transition-colors",
          disabled
            ? "cursor-not-allowed opacity-50"
            : "cursor-pointer hover:border-brand hover:bg-brand-soft",
          isDragActive && "border-brand bg-brand-soft",
          className
        ),
      })}
      aria-disabled={disabled}
    >
      <Input {...getInputProps({ "aria-label": label })} />
      <LuUpload className="size-7 text-muted-foreground" aria-hidden />
      <Button
        type="button"
        variant="ghost"
        className="h-auto whitespace-normal hover:bg-transparent disabled:opacity-100"
        disabled={disabled}
        aria-label={`${label}. ${t("prompt")}`}
      >
        {t("prompt")}
      </Button>
      <p className="text-xs text-muted-foreground">
        {t("limit", { size: maxSizeMb })}
      </p>
    </div>
  );
}
