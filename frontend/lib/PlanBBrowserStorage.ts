import { PLAN_B_STORAGE_PREFIX } from "@/shared/planb/PlanBTypes";

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  readonly length: number;
  key(index: number): string | null;
}

function defaultStorage(): StorageAdapter | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function planBKey(name: string): string {
  return name.startsWith(PLAN_B_STORAGE_PREFIX) ? name : `${PLAN_B_STORAGE_PREFIX}${name}`;
}

export function readPlanBStorage<T>(name: string, fallback: T, adapter?: StorageAdapter | null): T {
  const storage = adapter === undefined ? defaultStorage() : adapter;
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(planBKey(name));
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writePlanBStorage<T>(name: string, value: T, adapter?: StorageAdapter | null): boolean {
  const storage = adapter === undefined ? defaultStorage() : adapter;
  if (!storage) return false;
  try {
    storage.setItem(planBKey(name), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removePlanBStorage(name: string, adapter?: StorageAdapter | null): void {
  const storage = adapter === undefined ? defaultStorage() : adapter;
  if (!storage) return;
  try {
    storage.removeItem(planBKey(name));
  } catch {
    // ignore storage errors in private browsing mode
  }
}

export function clearPlanBBrowserStorage(adapter?: StorageAdapter | null): number {
  const storage = adapter === undefined ? defaultStorage() : adapter;
  if (!storage) return 0;
  const keysToDelete: string[] = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (key?.startsWith(PLAN_B_STORAGE_PREFIX)) keysToDelete.push(key);
  }
  for (const key of keysToDelete) storage.removeItem(key);
  return keysToDelete.length;
}
