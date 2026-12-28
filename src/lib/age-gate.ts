import { useSyncExternalStore } from "react";

import { readItem, writeItem } from "./storage";

const AGE_KEY = "parlament_age_ok";
const listeners = new Set<() => void>();

export const readAgeConfirmed = () => readItem(AGE_KEY) === "1";

export function confirmAge(): void {
  writeItem(AGE_KEY, "1");
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => void listeners.delete(notify);
}

/** null на сървъра и преди хидратация: тогава още не знаем. */
export function useAgeConfirmed(): boolean | null {
  return useSyncExternalStore<boolean | null>(subscribe, readAgeConfirmed, () => null);
}
