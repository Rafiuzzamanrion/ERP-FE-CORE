import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False on the server and in the first render, for things only the browser knows. */
export const useIsClient = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
