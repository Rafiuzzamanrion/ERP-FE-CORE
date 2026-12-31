import { z } from "zod";

import type { Translate } from "@/lib/validation";

export const importSchema = (t: Translate) =>
  z.object({
    file: z
      .custom<File | null>()
      .refine((file) => file !== null, { error: t("file") })
      .transform((file) => file as File),
  });
