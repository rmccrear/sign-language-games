import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  applyProgressEvent,
  initialProgress,
  levelFromXp,
  type Progress,
  type ProgressEvent,
} from '@sign-language-games/shared';

const STORAGE_KEY = 'slg.progress.v1';

/** Local date as YYYY-MM-DD (not UTC). */
function todayLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Safe load: try localStorage on web, fall back to fresh progress. */
function loadProgress(): Progress {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Progress;
        if (
          parsed &&
          typeof parsed.xp === 'number' &&
          typeof parsed.streak === 'number' &&
          parsed.deck &&
          Array.isArray(parsed.endings)
        ) {
          return parsed;
        }
      }
    }
  } catch {
    // Corrupt or unavailable storage: start fresh.
  }
  return initialProgress();
}

export type ProgressContextValue = {
  progress: Progress;
  level: ReturnType<typeof levelFromXp>;
  dispatch: (e: ProgressEvent) => { xpGained: number };
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  // Mirror of state so dispatch can compute xpGained synchronously.
  const progressRef = useRef<Progress>(progress);

  // Persist (web only; in-memory on native).
  useEffect(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      }
    } catch {
      // Storage full or unavailable: ignore.
    }
  }, [progress]);

  const dispatch = useCallback((e: ProgressEvent): { xpGained: number } => {
    const prev = progressRef.current;
    const next = applyProgressEvent(prev, e, todayLocal());
    const xpGained = next.xp - prev.xp;
    progressRef.current = next;
    setProgress(next);
    return { xpGained };
  }, []);

  const level = useMemo(() => levelFromXp(progress.xp), [progress.xp]);

  const value = useMemo<ProgressContextValue>(
    () => ({ progress, level, dispatch }),
    [progress, level, dispatch],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress must be used inside <ProgressProvider>');
  }
  return ctx;
}
