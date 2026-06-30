/**
 * Tiered storage helpers: try localStorage first, fall back to
 * sessionStorage if localStorage throws (private mode, quota exceeded,
 * disabled by user). If both fail the value lives only in memory.
 */

export function readSafeStorage(view: Window | null, key: string): string | null {
  if (!view) return null;

  try {
    const value = view.localStorage.getItem(key);
    if (value !== null) return value;
  } catch {
    // localStorage unavailable, fall through to sessionStorage.
  }

  try {
    return view.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeSafeStorage(view: Window | null, key: string, value: string): void {
  if (!view) return;

  try {
    view.localStorage.setItem(key, value);
    return;
  } catch {
    // localStorage write failed, try sessionStorage as backup tier.
  }

  try {
    view.sessionStorage.setItem(key, value);
  } catch {
    // Both storages unavailable; preference will not persist.
  }
}
