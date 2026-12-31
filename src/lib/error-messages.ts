import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { z } from "zod";

import messages from "../../messages/en.json";

export type ErrorKey = keyof typeof messages.errors;

const apiErrorSchema = z.object({
  code: z.string(),
  errors: z
    .array(z.object({ field: z.string(), message: z.string() }))
    .optional(),
});

export interface KnownError {
  code: string;
  errors: { field: string; message: string }[];
}

/** Which form field a code belongs to, when the form has it. */
const FIELD_OF_CODE: Record<string, string> = {
  INVALID_DOCUMENT: "file",
  INVALID_IMPORT_FILE: "file",
  IMPORT_FILE_TOO_LARGE: "file",
  IMPORT_TOO_MANY_ROWS: "file",
  DOCUMENT_TOO_LARGE: "file",
  EMAIL_TAKEN: "email",
  PHONE_TAKEN: "phone",
  INVALID_CODE: "code",
  PASSWORD_REQUIRED: "password",
  ROLE_NAME_TAKEN: "name",
  ALREADY_MEMBER: "email",
  USER_NOT_FOUND: "email",
  INVALID_CURRENT_PASSWORD: "current_password",
  INVALID_END_DATE: "valid_until",
  PLAN_UNCHANGED: "plan_code",
};

/** Say themselves what is wrong. Of all other codes, our own text is shown. */
const SPEAKING_CODES = ["VALIDATION_ERROR", "INVALID_JOB_DATE"];

/** Reads an RTK Query error. Anything unexpected becomes UNKNOWN. */
export function toApiError(error: unknown): KnownError {
  if (typeof error === "object" && error !== null && "status" in error) {
    if (error.status === "FETCH_ERROR" || error.status === "TIMEOUT_ERROR") {
      return { code: "NETWORK_ERROR", errors: [] };
    }
    const body = apiErrorSchema.safeParse("data" in error ? error.data : null);
    if (body.success) {
      return { code: body.data.code, errors: body.data.errors ?? [] };
    }
  }
  return { code: "UNKNOWN", errors: [] };
}

/** The API understood the request and refused it. Not a fault of the server. */
export function isRefused(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("status" in error))
    return false;
  const { status } = error;
  return typeof status === "number" && status >= 400 && status < 500;
}

export function errorKey(code: string): ErrorKey {
  return code in messages.errors ? (code as ErrorKey) : "UNKNOWN";
}

interface ApplyOptions<T extends FieldValues> {
  fields: Path<T>[];
  setError: UseFormSetError<T>;
  /** Translates a key of the "errors" messages. */
  t: (key: ErrorKey) => string;
}

/**
 * Shows a backend error on the form. Returns the message that belongs to no field,
 * for the caller to show above the form, or null when every part found its field.
 */
export function applyApiError<T extends FieldValues>(
  error: unknown,
  { fields, setError, t }: ApplyOptions<T>
): string | null {
  const { code, errors } = toApiError(error);
  const message = t(errorKey(code));
  const show = (name: Path<T>, text: string, shouldFocus: boolean) =>
    setError(name, { type: "server", message: text }, { shouldFocus });
  const find = (name: string | undefined) =>
    fields.find((field) => field === name);

  if (errors.length > 0) {
    const isSpeaking = SPEAKING_CODES.includes(code);
    let shown = 0;
    for (const item of errors) {
      const field = find(item.field);
      if (field)
        show(field, isSpeaking ? item.message : message, shown++ === 0);
    }
    return shown === errors.length ? null : message;
  }

  const field = find(FIELD_OF_CODE[code]);
  if (!field) return message;
  show(field, message, true);
  return null;
}
