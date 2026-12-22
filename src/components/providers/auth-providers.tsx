"use client";

import type { ReactNode } from "react";

import { MotionProvider } from "@/components/shared/motion/motion-provider";
import { signedOutBridge } from "@/redux/session-bridge";

import { StoreProvider } from "./store-provider";

/** For the screens before somebody has signed in. */
export function AuthProviders({ children }: { children: ReactNode }) {
  return (
    <StoreProvider bridge={signedOutBridge}>
      <MotionProvider>{children}</MotionProvider>
    </StoreProvider>
  );
}
