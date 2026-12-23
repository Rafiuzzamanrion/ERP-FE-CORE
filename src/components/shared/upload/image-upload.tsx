"use client";

import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";

import { LoadingButton } from "../loading-button";
import { FileDropzone } from "./file-dropzone";

/** What the backend takes. */
const IMAGES = {
  "image/png": [".png"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/webp": [".webp"],
};

interface ImageUploadProps {
  /** Names the field for screen readers. */
  label: string;
  /** The current picture, or what stands in for it. */
  preview: ReactNode;
  hasImage: boolean;
  /** Both resolve to true when it worked, and report their own errors. */
  onSave: (file: File) => Promise<boolean>;
  onRemove: () => Promise<boolean>;
}

/** Replaces or removes one picture, such as a logo. */
export function ImageUpload({
  label,
  preview,
  hasImage,
  onSave,
  onRemove,
}: ImageUploadProps) {
  const t = useTranslations("upload");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<"save" | "remove" | null>(null);

  const run = async (action: "save" | "remove") => {
    setBusy(action);
    try {
      const isDone =
        action === "remove" ? await onRemove() : file && (await onSave(file));
      if (isDone) setFile(null);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="shrink-0">{preview}</div>
      <div className="min-w-0 flex-1 space-y-3">
        <FileDropzone
          label={label}
          accept={IMAGES}
          value={file}
          onChange={setFile}
          disabled={busy !== null}
          className="p-4"
        />
        {file ? (
          <LoadingButton
            size="sm"
            isLoading={busy === "save"}
            onClick={() => void run("save")}
          >
            {t("save")}
          </LoadingButton>
        ) : hasImage ? (
          <LoadingButton
            size="sm"
            variant="outline"
            isLoading={busy === "remove"}
            onClick={() => void run("remove")}
          >
            {t("removeImage")}
          </LoadingButton>
        ) : null}
      </div>
    </div>
  );
}
