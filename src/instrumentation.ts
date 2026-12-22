import { serverEnv } from "@/lib/env";

/** Runs once when the server starts, so a wrong variable stops it at once. */
export function register() {
  serverEnv();
}
