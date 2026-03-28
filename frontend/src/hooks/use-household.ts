import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "household_id";

let listeners: Array<() => void> = [];

function subscribe(listener: () => void) {
  listeners = [...listeners, listener];
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

function getSnapshot(): string | null {
  return localStorage.getItem(STORAGE_KEY);
}

function getServerSnapshot(): string | null {
  return null;
}

export function useHouseholdId() {
  const householdId = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setHouseholdId = useCallback((id: string | null) => {
    if (id === null) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, id);
    }
    for (const listener of listeners) listener();
  }, []);

  return { householdId, setHouseholdId } as const;
}
