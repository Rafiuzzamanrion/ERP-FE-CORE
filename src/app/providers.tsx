"use client";

import { useEffect, useLayoutEffect } from "react";
import { Provider } from "react-redux";
import { PopupProvider } from "@/components/shared/popup";
import { store } from "@/store";
import ErrorBoundary from "@/components/shared/ErrorBoundary";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { restorePreferences } from "@/store/slices/uiSlice";
import { DynamicThemeProvider } from "@/components/layout/DynamicThemeProvider";

// What the server rendered with: the defaults, before restorePreferences().
// Parts of the page inside a Suspense boundary hydrate later than this provider,
// and must still start from the same state as the server.
const serverState = store.getState();

// TODO(auth): the Auth.js session provider goes here in the next prompt.
function ThemeSync({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.ui.theme);

  // A layout effect, so a saved dark theme is restored before the first paint.
  useLayoutEffect(() => {
    dispatch(restorePreferences());
  }, [dispatch]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store} serverState={serverState}>
      <ErrorBoundary>
        <ThemeSync>
          <DynamicThemeProvider>{children}</DynamicThemeProvider>
        </ThemeSync>
        <PopupProvider />
      </ErrorBoundary>
    </Provider>
  );
}
