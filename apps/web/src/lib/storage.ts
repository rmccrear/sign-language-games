/**
 * The one place the app touches localStorage. It is missing on native and
 * during static rendering, and it can throw (private mode, quota), so every
 * call is guarded and none of them throws.
 */
function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** The stored string, or null when there is none or storage is unavailable. */
export function readStorage(key: string): string | null {
  try {
    return storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Returns false when the value was not stored (storage full, blocked or missing). */
export function writeStorage(key: string, value: string): boolean {
  const target = storage();
  if (!target) return false;
  try {
    target.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key: string): void {
  try {
    storage()?.removeItem(key);
  } catch {
    // nothing to remove from
  }
}
