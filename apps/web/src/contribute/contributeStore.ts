/**
 * Browser persistence + upload for the "Contribute signs" mode.
 * Plain functions, no React. All localStorage access is guarded so the module
 * is safe to import (and call) in non-browser environments.
 */
import {
  DOMINANT_HANDS,
  SIGNER_FLUENCIES,
  validateSampleTake,
  type DominantHand,
  type SampleTake,
  type SignerFluency,
} from '@sign-language-games/shared';
import { API_URL } from '../lib/api';

export type SignerProfile = {
  signerId: string;
  fluency?: SignerFluency;
  dominantHand?: DominantHand;
  consented: boolean;
};

const PROFILE_KEY = 'slg.contribute.profile';
const TAKES_KEY = 'slg.contribute.takes';
const MAX_LOCAL_TAKES = 200;

function readStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Returns false when the browser refused the write (storage full or blocked). */
function writeStorage(key: string, value: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** 'sg_' + 16 random chars from [a-z0-9]. */
export function newSignerId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  let out = 'sg_';
  for (let i = 0; i < bytes.length; i++) {
    out += chars.charAt((bytes[i] ?? 0) % chars.length);
  }
  return out;
}

/**
 * Load the signer profile from localStorage. If missing or corrupt, returns a
 * fresh profile (NOT saved until saveProfile is called).
 */
export function loadProfile(): SignerProfile {
  const raw = readStorage(PROFILE_KEY);
  if (raw !== null) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        typeof (parsed as { signerId?: unknown }).signerId === 'string' &&
        typeof (parsed as { consented?: unknown }).consented === 'boolean'
      ) {
        const obj = parsed as {
          signerId: string;
          consented: boolean;
          fluency?: unknown;
          dominantHand?: unknown;
        };
        const profile: SignerProfile = {
          signerId: obj.signerId,
          consented: obj.consented,
        };
        if (
          typeof obj.fluency === 'string' &&
          (SIGNER_FLUENCIES as readonly string[]).includes(obj.fluency)
        ) {
          profile.fluency = obj.fluency as SignerFluency;
        }
        if (
          typeof obj.dominantHand === 'string' &&
          (DOMINANT_HANDS as readonly string[]).includes(obj.dominantHand)
        ) {
          profile.dominantHand = obj.dominantHand as DominantHand;
        }
        return profile;
      }
    } catch {
      // corrupt JSON: fall through to a fresh profile
    }
  }
  return { signerId: newSignerId(), consented: false };
}

export function saveProfile(p: SignerProfile): void {
  writeStorage(PROFILE_KEY, JSON.stringify(p));
}

/** Load locally saved takes; corrupt storage -> []. */
export function loadLocalTakes(): SampleTake[] {
  const raw = readStorage(TAKES_KEY);
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const takes: SampleTake[] = [];
    for (const item of parsed) {
      const result = validateSampleTake(item);
      if (result.ok) takes.push(result.take);
    }
    return takes;
  } catch {
    return [];
  }
}

/**
 * Append a take and save. The list is capped at 200, and when the browser's
 * storage is full the oldest takes are dropped until the new one fits.
 * Returns the list as it is now stored; `saved` is false when not even the
 * new take alone could be written, and then the stored list is unchanged.
 */
export function addLocalTake(take: SampleTake): { takes: SampleTake[]; saved: boolean } {
  const before = loadLocalTakes();
  const takes = [...before, take];
  while (takes.length > MAX_LOCAL_TAKES) {
    takes.shift();
  }
  for (;;) {
    if (writeStorage(TAKES_KEY, JSON.stringify(takes))) return { takes, saved: true };
    if (takes.length <= 1) return { takes: before, saved: false };
    takes.shift();
  }
}

export function clearLocalTakes(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TAKES_KEY);
  } catch {
    // ignore
  }
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Download {exportedAt, takes} as a JSON file (browser only). */
export function downloadTakesJson(takes: readonly SampleTake[]): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const now = new Date();
  const stamp =
    `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}` +
    `-${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;

  const blob = new Blob([JSON.stringify({ exportedAt: now.toISOString(), takes })], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sign-samples-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * POST one take to the API. Uses raw fetch (not postJSON) so the error body
 * can be surfaced to the caller. Never throws.
 */
export async function submitTake(
  take: SampleTake,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    const res = await fetch(`${API_URL}/samples`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(take),
    });

    if (res.status === 201) {
      let id = '';
      try {
        const body = (await res.json()) as { id?: unknown };
        if (typeof body.id === 'string') id = body.id;
        else if (typeof body.id === 'number') id = String(body.id);
      } catch {
        // 201 without a body: still a success
      }
      return { ok: true, id };
    }

    let message = res.statusText;
    try {
      const body = (await res.json()) as { error?: unknown };
      if (typeof body.error === 'string' && body.error.length > 0) {
        message = body.error;
      }
    } catch {
      // no (or non-JSON) error body: keep statusText
    }
    return { ok: false, error: `${res.status}: ${message}` };
  } catch {
    return { ok: false, error: 'Could not reach the server' };
  }
}
