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
  /** In millions of bytes. */
  maxSizeMb?: number;
  /** Names the types that are accepted, such as "PDF, JPEG". */
  types?: string;
  /** Shows why a file is refused. Without it, a toast does. */
  onReject?: (message: string) => void;
  id?: string;
  describedBy?: string;
  isInvalid?: boolean;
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
  types,
  onReject = toast.error,
  id,
  describedBy,
  isInvalid,
  progress,
  disabled = false,
  className,
}: FileDropzoneProps) {
  const t = useTranslations("upload");
  const isUploading = progress !== undefined;

  const explain = ([rejection]: FileRejection[]) => {
    const code = rejection?.errors[0]?.code;
    if (code === ErrorCode.FileTooLarge) {
      onReject(t("tooLarge", { size: maxSizeMb }));
    } else if (code === ErrorCode.FileInvalidType) {
      onReject(t("wrongType"));
    } else {
      onReject(t("failed"));
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept,
    maxSize: maxSizeMb * 1_000_000,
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
          isInvalid && "border-destructive ring-[3px] ring-destructive/20",
          className
        ),
      })}
      aria-disabled={disabled}
    >
      <Input
        {...getInputProps({
          id,
          "aria-label": label,
          "aria-describedby": describedBy,
          "aria-invalid": isInvalid,
        })}
      />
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
        {[types, t("limit", { size: maxSizeMb })].filter(Boolean).join(". ")}
      </p>
    </div>
  );
}
