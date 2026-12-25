import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** false on the server and during hydration, true afterwards — no effect/setState needed. */
export const useIsClient = () =>
  useSyncExternalStore(noop, () => true, () => false);
