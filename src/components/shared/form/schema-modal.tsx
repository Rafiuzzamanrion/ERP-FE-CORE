"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import {
  useForm,
  type Control,
  type DefaultValues,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";
import type { z } from "zod";

import { applyApiError, toApiError } from "@/lib/error-messages";
import { toast } from "@/lib/toast";

import { FormModal } from "./form-modal";

interface SchemaModalProps<TIn extends FieldValues, TOut> {
  title: string;
  description?: string;
  submitLabel?: string;
  schema: z.ZodType<TOut, TIn>;
  values: TIn;
  /** Sends the values, and resolves to the answer of the API. */
  save: (values: TOut) => Promise<{ error?: unknown }>;
  isLoading: boolean;
  saved: (values: TOut) => string;
  /** Where the API's field names start, such as "custom." for the custom fields. */
  prefix?: string;
  onClose: () => void;
  className?: string;
  children: (control: Control<TIn, unknown, TOut>) => ReactNode;
}

/**
 * One form in a dialog, from its schema and its fields. It shows the errors of the API,
 * says when it worked and closes. Render it only while it is open.
 */
export function SchemaModal<TIn extends FieldValues, TOut extends FieldValues>({
  title,
  description,
  submitLabel,
  schema,
  values,
  save,
  isLoading,
  saved,
  prefix = "",
  onClose,
  children,
  className,
}: SchemaModalProps<TIn, TOut>) {
  const t = useTranslations("common");
  const te = useTranslations("errors");
  const [alert, setAlert] = useState<string | null>(null);
  const { control, handleSubmit, setError } = useForm<TIn, unknown, TOut>({
    resolver: zodResolver(schema),
    defaultValues: values as DefaultValues<TIn>,
  });

  const submit = handleSubmit(async (body) => {
    setAlert(null);
    const { error } = await save(body);
    if (error) {
      const { code, errors } = toApiError(error);
      const named = errors.map((item) => ({
        ...item,
        field: item.field.startsWith(prefix)
          ? item.field.slice(prefix.length)
          : item.field,
      }));
      setAlert(
        applyApiError(
          { status: 422, data: { code, errors: named } },
          {
            fields: named
              .map(({ field }) => field)
              .filter(
                (field) => (field.split(".")[0] ?? "") in values
              ) as FieldPath<TIn>[],
            setError,
            t: te,
          }
        )
      );
      return;
    }
    toast.success(saved(body));
    onClose();
  });

  return (
    <FormModal
      title={title}
      description={description}
      submitLabel={submitLabel ?? t("save")}
      className={className}
      onClose={onClose}
      onSubmit={submit}
      isLoading={isLoading}
      alert={alert}
    >
      {children(control)}
    </FormModal>
  );
}
