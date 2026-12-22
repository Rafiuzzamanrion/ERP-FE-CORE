import { configureStore } from "@reduxjs/toolkit";

import { baseApi } from "./base-api";
import type { SessionBridge } from "./session-bridge";
import uiReducer from "./slices/ui.slice";

/** One store for each request on the server, so that nobody sees another's data. */
export function makeStore(bridge: SessionBridge) {
  return configureStore({
    reducer: { ui: uiReducer, [baseApi.reducerPath]: baseApi.reducer },
    middleware: (getDefault) =>
      getDefault({ thunk: { extraArgument: bridge } }).concat(
        baseApi.middleware
      ),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
