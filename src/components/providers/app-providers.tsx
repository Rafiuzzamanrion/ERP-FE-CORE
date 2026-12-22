"use client";

import type { ReactNode } from "react";

import { ViewerTimezoneProvider } from "@/components/shared/date-time";
import { MotionProvider } from "@/components/shared/motion/motion-provider";
import { useGetMeQuery } from "@/features/auth/auth.api";
import type { AppSession } from "@/lib/auth-client";
import { DEFAULT_TIMEZONE } from "@/lib/date";

import { DynamicThemeProvider } from "./dynamic-theme-provider";
import { SessionProvider, useSessionStore } from "./session-provider";
import { SocketProvider } from "./socket-provider";
import { StoreProvider } from "./store-provider";

function SessionStoreProvider({ children }: { children: ReactNode }) {
  return <StoreProvider bridge={useSessionStore()}>{children}</StoreProvider>;
}

function ProfileTimezone({ children }: { children: ReactNode }) {
  const { data: me } = useGetMeQuery();
  return (
    <ViewerTimezoneProvider value={me?.user.timezone ?? DEFAULT_TIMEZONE}>
      {children}
    </ViewerTimezoneProvider>
  );
}

interface AppProvidersProps {
  session: AppSession;
  children: ReactNode;
}

/** For the signed-in areas. Messages and the theme come from the root layout. */
export function AppProviders({ session, children }: AppProvidersProps) {
  return (
    <SessionProvider session={session}>
      <SessionStoreProvider>
        <SocketProvider>
          <DynamicThemeProvider>
            <ProfileTimezone>
              <MotionProvider>{children}</MotionProvider>
            </ProfileTimezone>
          </DynamicThemeProvider>
        </SocketProvider>
      </SessionStoreProvider>
    </SessionProvider>
  );
}
