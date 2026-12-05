"use client";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Pages depend on the visitor's local date, the address bar and the signed-in session, none of which exist
 * on the server, so everything inside renders in the browser only.
 */
export function ClientOnly({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return mounted ? <>{children}</> : null;
}
