import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement, ReactNode } from "react";

import { SessionProvider } from "@/components/providers/session-provider";
import { StoreProvider } from "@/components/providers/store-provider";
import { MotionProvider } from "@/components/shared/motion/motion-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { AppSession } from "@/lib/auth-client";
import { DEFAULT_TIMEZONE } from "@/lib/date";
import { signedOutBridge } from "@/redux/session-bridge";

import messages from "../../messages/en.json";

interface Options {
  /** Signs somebody in. */
  session?: AppSession;
}

/** Renders with the same providers as the app, and returns a `user` to act with. */
export function renderWithProviders(
  ui: ReactElement,
  { session }: Options = {}
) {
  function Wrapper({ children }: { children: ReactNode }) {
    const page = (
      <StoreProvider
        bridge={
          session
            ? { ...signedOutBridge, getAccessToken: () => session.accessToken }
            : signedOutBridge
        }
      >
        <MotionProvider>{children}</MotionProvider>
      </StoreProvider>
    );
    return (
      <NextIntlClientProvider
        locale="en"
        messages={messages}
        timeZone={DEFAULT_TIMEZONE}
      >
        <TooltipProvider>
          {session ? (
            <SessionProvider session={session}>{page}</SessionProvider>
          ) : (
            page
          )}
        </TooltipProvider>
      </NextIntlClientProvider>
    );
  }
  return { user: userEvent.setup(), ...render(ui, { wrapper: Wrapper }) };
}
