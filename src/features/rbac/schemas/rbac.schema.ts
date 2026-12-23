import { z } from "zod";

import { rules, type Translate } from "@/lib/validation";

import { PLATFORM_ROLES } from "../types/rbac.types";

export const roleSchema = (t: Translate) =>
  z.object({
    name: rules(t).text,
    description: z
      .string()
      .trim()
      .max(255, { error: t("tooLong") }),
    requires_two_factor: z.boolean(),
    permissions: z.record(z.string(), z.enum(["own", "team", "all"])),
  });

export const staffSchema = (t: Translate) =>
  z.object({
    email: rules(t).email,
    role: z.enum(PLATFORM_ROLES, { error: t("required") }),
  });
