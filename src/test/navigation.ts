import { useSyncExternalStore } from "react";
import { vi } from "vitest";

/**
 * Stands in for next/navigation. Use it as
 * `vi.mock("next/navigation", () => import("@/test/navigation"))`.
 */
let query = "";
const listeners = new Set<() => void>();

/** Goes to an address, as `replace` of the router does. */
export function setAddress(href: string) {
  query = href.split("?")[1] ?? "";
  listeners.forEach((listener) => listener());
}

export const router = {
  push: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
  replace: vi.fn((href: string) => setAddress(href)),
};

export const useRouter = () => router;
export const usePathname = () => "/here";
export function useSearchParams() {
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => query,
    () => query
  );
  return new URLSearchParams(current);
}
