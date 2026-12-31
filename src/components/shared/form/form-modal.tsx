"use client";

import { useTranslations } from "next-intl";
import { useId, type FormEventHandler, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";

import { LoadingButton } from "../loading-button";
import { Modal } from "../modal";
import { FormAlert } from "./form-alert";

interface FormModalProps {
  title: string;
  description?: string;
  onClose: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitLabel: string;
  isLoading: boolean;
  isDestructive?: boolean;
  /** An error that belongs to none of the fields. */
  alert: string | null;
  children: ReactNode;
  className?: string;
}

/** A form in a dialog. Render it only while it is open, so that it starts fresh. */
export function FormModal({
  title,
  description,
  onClose,
  onSubmit,
  submitLabel,
  isLoading,
  isDestructive = false,
  alert,
  children,
  className,
}: FormModalProps) {
  const t = useTranslations("common");
  const id = useId();
  return (
    <Modal
      open
      onOpenChange={(open) => !open && !isLoading && onClose()}
      title={title}
      description={description}
      className={className}
      footer={
        <>
          <Button variant="outline" disabled={isLoading} onClick={onClose}>
            {t("cancel")}
          </Button>
          <LoadingButton
            type="submit"
            form={id}
            variant={isDestructive ? "destructive" : "default"}
            isLoading={isLoading}
          >
            {submitLabel}
          </LoadingButton>
        </>
      }
    >
      <form id={id} onSubmit={onSubmit} noValidate>
        <FieldGroup className="gap-5">
          <FormAlert message={alert} />
          {children}
        </FieldGroup>
      </form>
    </Modal>
  );
}
