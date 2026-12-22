"use client";

import { useSyncExternalStore } from "react";
import { z } from "zod";

import type { PendingChallenge } from "@/lib/sign-in-code";

const KEY = "erp.challenge";

const schema = z.object({
  id: z.string(),
  emailHint: z.string(),
  next: z.string().nullable(),
});

export interface StoredChallenge extends PendingChallenge {
  /** Where the person wanted to go. */
  next: string | null;
}

/** Only for this tab, and only until the code is entered. It is not a secret by itself. */
export const saveChallenge = (challenge: StoredChallenge) =>
  sessionStorage.setItem(KEY, JSON.stringify(challenge));

export const clearChallenge = () => sessionStorage.removeItem(KEY);

export function parseChallenge(text: string | null): StoredChallenge | null {
  if (!text) return null;
  try {
    return schema.safeParse(JSON.parse(text)).data ?? null;
  } catch {
    return null;
  }
}

const subscribe = () => () => {};

/** Undefined until the browser has looked. */
export function usePendingChallenge(): StoredChallenge | null | undefined {
  const text = useSyncExternalStore(
    subscribe,
    () => sessionStorage.getItem(KEY),
    () => undefined
  );
  return text === undefined ? undefined : parseChallenge(text);
}
