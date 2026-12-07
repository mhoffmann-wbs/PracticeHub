import type { z } from 'zod';

// Every browser storage key starts with "ph." and every stored value is validated on load:
// corrupt or outdated data counts as missing (docs/architecture.md, "Storage in the browser").
const PREFIX = 'ph.';

export function readStored<T>(key: string, schema: z.ZodType<T>): T | undefined {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw === null) return undefined;
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : undefined;
  } catch {
    // storage unavailable (private mode, blocked) or not JSON
    return undefined;
  }
}

/** Returns whether it was stored. */
export function writeStored(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    // storage unavailable or full; the app keeps working without persistence
    return false;
  }
}

/** Like readStored/writeStored, but for this browser tab only (sessionStorage). */
export function readSession<T>(key: string, schema: z.ZodType<T>): T | undefined {
  try {
    const raw = sessionStorage.getItem(PREFIX + key);
    if (raw === null) return undefined;
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

export function writeSession(key: string, value: unknown): void {
  try {
    if (value === undefined) sessionStorage.removeItem(PREFIX + key);
    else sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // storage unavailable
  }
}

/** Removes every stored key (without the "ph." prefix) that `match` accepts. */
export function removeStored(match: (key: string) => boolean): void {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k): k is string => !!k?.startsWith(PREFIX));
    for (const key of keys) if (match(key.slice(PREFIX.length))) localStorage.removeItem(key);
  } catch {
    // storage unavailable
  }
}
