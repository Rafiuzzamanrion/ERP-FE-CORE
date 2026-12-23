import { z } from "zod";

import { rules, type Translate } from "@/lib/validation";

export const inviteSchema = (t: Translate) => {
  const { text, email } = rules(t);
  return z.object({ name: text, email, role_ids: z.array(z.string()) });
};

export const profileSchema = (t: Translate) => {
  const { text, phone } = rules(t);
  return z.object({ name: text, phone, timezone: z.string() });
};
