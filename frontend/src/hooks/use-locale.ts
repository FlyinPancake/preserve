import { useCallback, useSyncExternalStore } from "react";
import {
  getLocale,
  setLocale as setParaglideLocale,
  type AvailableLocale,
} from "@/paraglide/runtime.js";

let listeners: Array<() => void> = [];

function subscribe(listener: () => void) {
  listeners = [...listeners, listener];
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

function getSnapshot(): AvailableLocale {
  return getLocale();
}

export function useLocale() {
  const locale = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const setLocale = useCallback((next: AvailableLocale) => {
    void setParaglideLocale(next, { reload: false });
    for (const listener of listeners) listener();
  }, []);

  return { locale, setLocale } as const;
}
