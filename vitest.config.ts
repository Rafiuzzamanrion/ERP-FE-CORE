import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    // Typing into whole forms is slow on a busy machine.
    testTimeout: 20_000,
    env: {
      NEXT_PUBLIC_API_URL: "http://127.0.0.1:8000/api/v1",
      NEXT_PUBLIC_SOCKET_URL: "http://127.0.0.1:8000",
      AUTH_SECRET: "test-only-secret-test-only-secret-test",
      AUTH_URL: "http://localhost:3000",
    },
  },
});
