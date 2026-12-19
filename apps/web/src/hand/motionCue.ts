import type { MotionState } from '@sign-language-games/shared';

export function motionCue(m: MotionState, reveal = true): string {
  if (m.phase === 'idle') {
    if (!reveal) return 'Make the start shape and hold it still';
    if (m.hint) return m.hint;
    return m.letter === 'J'
      ? 'Make an I to start'
      : 'Point your index finger up to start';
  }
  if (m.phase === 'arming') return 'Hold still…';
  if (m.phase === 'ready') {
    if (!reveal) return `Now draw ${m.letter}, then stop`;
    if (m.hint) return `${m.hint}. Draw it again!`;
    return m.letter === 'J'
      ? 'Now draw J: down, then hook'
      : 'Now draw Z: across, slant down, across';
  }
  if (m.phase === 'drawing') return 'Keep going, then stop…';
  return 'Got it! ✓';
}

export function motionPercent(m: MotionState): number {
  if (m.phase === 'idle') return 0;
  if (m.phase === 'arming') return 25;
  if (m.phase === 'ready') return 50;
  if (m.phase === 'drawing') return 75;
  return 100;
}

export function motionTrail(m: MotionState | null): MotionState['trail'] | undefined {
  if (m === null) return undefined;
  return m.phase === 'drawing' || m.phase === 'done' ? m.trail : undefined;
}
