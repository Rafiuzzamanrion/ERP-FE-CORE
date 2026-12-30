import { z } from "zod";

import type { Translate } from "@/lib/validation";

import type { DocumentType, EmployeeDocument } from "../types/hrm.types";
import { hrmRules } from "./fields";

export const documentValues = (document?: EmployeeDocument) => ({
  file: null as File | null,
  document_type_id: document?.type.id ?? "",
  title: document?.title ?? "",
  number: "",
  issued_on: "",
  expires_on: "",
});

/** What is needed depends on the type. A saved number stays when it is left empty. */
export const documentSchema = (
  types: DocumentType[],
  hasNumber: boolean,
  t: Translate
) => {
  const r = hrmRules(t);
  return (
    z
      .object({
        file: z
          .custom<File | null>()
          .refine((file) => file !== null, { error: t("file") }),
        document_type_id: r.required,
        title: z
          .string()
          .trim()
          .min(1, { error: t("required") })
          .max(160, { error: t("tooLong") }),
        number: r.optionalText(60),
        issued_on: r.optional,
        expires_on: r.optional,
      })
      .superRefine((values, context) => {
        const type = types.find(({ id }) => id === values.document_type_id);
        const need = (path: "number" | "expires_on") =>
          context.addIssue({
            code: "custom",
            path: [path],
            message: t("required"),
          });
        if (type?.requires_number && !values.number && !hasNumber)
          need("number");
        if (type?.requires_expiry && !values.expires_on) need("expires_on");
      })
      // The rule above has made sure of it.
      .transform((values) => ({ ...values, file: values.file as File }))
  );
};
