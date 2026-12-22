"use client";

import { useState, type ReactNode } from "react";
import { Provider } from "react-redux";

import type { SessionBridge } from "@/redux/session-bridge";
import { makeStore } from "@/redux/store";

interface StoreProviderProps {
  bridge: SessionBridge;
  children: ReactNode;
}

export function StoreProvider({ bridge, children }: StoreProviderProps) {
  const [store] = useState(() => makeStore(bridge));
  return <Provider store={store}>{children}</Provider>;
}
