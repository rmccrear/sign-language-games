import type { MotionState } from '@sign-language-games/shared';
import { copy } from '../copy/en';

export function motionCue(m: MotionState, reveal = true): string {
  if (m.phase === 'idle') {
    if (!reveal) return copy.motion.idleHidden;
    if (m.hint) return m.hint;
    return m.letter === 'J' ? copy.motion.idleJ : copy.motion.idleZ;
  }
  if (m.phase === 'arming') return copy.motion.arming;
  if (m.phase === 'ready') {
    if (!reveal) return copy.motion.readyHidden(m.letter);
    if (m.hint) return copy.motion.readyHint(m.hint);
    return m.letter === 'J' ? copy.motion.readyJ : copy.motion.readyZ;
  }
  if (m.phase === 'drawing') return copy.motion.drawing;
  return copy.motion.done;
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
