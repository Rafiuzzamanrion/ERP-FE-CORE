import type { Challenge } from "@/features/auth/types/auth.types";

export interface PendingChallenge {
  id: string;
  emailHint: string;
}

const PREFIX = "two_factor";

/** Auth.js can hand the browser only one string when a sign-in needs a second step. */
export const encodeChallenge = (challenge: Challenge) =>
  [PREFIX, challenge.challenge_id, challenge.email_hint].join("|");

export function decodeChallenge(code: string): PendingChallenge | null {
  const [prefix, id, emailHint] = code.split("|");
  return prefix === PREFIX && id && emailHint ? { id, emailHint } : null;
}
