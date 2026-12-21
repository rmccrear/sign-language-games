/**
 * Spelling (Phase 3): fingerspell one of several words letter by letter.
 * Pure state machine; the UI feeds it confirmed letters.
 *
 * CONTRACT (written by Claude; implementation below by Fireworks).
 */
import type { SignLetter } from './hand';
import { SIGN_LETTERS } from './hand';

export type SpellState = {
  /** The words on offer, upper-case. */
  words: readonly string[];
  /** Letters confirmed so far, upper-case (e.g. "FO"). */
  typed: string;
  /** Words that still start with `typed`, in `words` order. */
  candidates: readonly string[];
  /** The word once `typed` equals one of the candidates exactly; null until then. */
  done: string | null;
  /** How many accepted letters were only 'close'. */
  closeCount: number;
  /** Rejected attempts (a letter that no candidate expects next). */
  misses: number;
  /** The tier of each letter in `typed`, same length as `typed`. */
  tiers: readonly ('exact' | 'close')[];
  /**
   * Keys `${index}:${letter}` for every accepted letter (index = 0-based
   * position in the word). Each (position, letter) pair earns practice
   * credit once: undoing and re-signing the same letter earns nothing, but a
   * corrected letter (a different letter at the same position) does. Undo
   * never removes keys.
   */
  credited: readonly string[];
};

/** Start: typed '', candidates = words, done null, counters 0, credited []. Words are upper-cased. */
export type SpellStart = (words: readonly string[]) => SpellState;

/**
 * The distinct letters some candidate expects next (in candidate order),
 * or [] when done. These are the letters the recognizer should grade.
 */
export type SpellExpected = (s: SpellState) => SignLetter[];

/**
 * Feed one confirmed letter. If done already, returns s unchanged.
 * If `letter` is not in spellExpected(s): misses + 1, nothing else changes.
 * Otherwise typed += letter, candidates filtered by the new prefix,
 * closeCount + 1 when tier is 'close', done = typed if it equals a candidate,
 * and the key for the new (position, letter) pair is appended to `credited`
 * if not already present. Never mutates s.
 */
export type SpellStep = (s: SpellState, letter: SignLetter, tier: 'exact' | 'close') => SpellState;

/**
 * Remove the last typed letter. If done or nothing typed, returns s itself.
 * `credited` is left unchanged: each (position, letter) pair earns once, so
 * undoing and re-signing the same letter earns nothing, but a corrected
 * letter does.
 */
export type SpellUndo = (s: SpellState) => SpellState;

/** True only when `next` accepted a letter whose (position, letter) pair was never credited before. */
export type SpellEarns = (prev: SpellState, next: SpellState) => boolean;

const VALID_LETTERS: ReadonlySet<string> = new Set<string>(SIGN_LETTERS);

export const spellStart: SpellStart = (words) => {
  const upper = words.map((w) => w.toUpperCase());
  return {
    words: upper,
    typed: '',
    candidates: [...upper],
    done: null,
    closeCount: 0,
    misses: 0,
    tiers: [],
    credited: [],
  };
};

export const spellExpected: SpellExpected = (s) => {
  if (s.done !== null) return [];
  const out: SignLetter[] = [];
  const seen = new Set<string>();
  for (const word of s.candidates) {
    const next = word[s.typed.length];
    if (next === undefined) continue;
    if (!VALID_LETTERS.has(next)) continue;
    if (seen.has(next)) continue;
    seen.add(next);
    out.push(next as SignLetter);
  }
  return out;
};

export const spellStep: SpellStep = (s, letter, tier) => {
  if (s.done !== null) return s;
  if (!spellExpected(s).includes(letter)) {
    return { ...s, misses: s.misses + 1 };
  }
  const typed = s.typed + letter;
  const candidates = s.candidates.filter((w) => w.startsWith(typed));
  const done = candidates.includes(typed) ? typed : null;
  const key = `${s.typed.length}:${letter}`;
  const credited = s.credited.includes(key) ? s.credited : [...s.credited, key];
  return {
    ...s,
    typed,
    candidates,
    done,
    closeCount: s.closeCount + (tier === 'close' ? 1 : 0),
    tiers: [...s.tiers, tier],
    credited,
  };
};

/**
 * Undo the last letter: a finished word is a choice already made and
 * cannot be undone, so a done state (or an empty `typed`) returns s itself.
 * `credited` is left unchanged (each position and letter pair earns once).
 */
export const spellUndo: SpellUndo = (s) => {
  if (s.done !== null || s.typed === '') return s;
  const typed = s.typed.slice(0, -1);
  const removedTier = s.tiers[s.tiers.length - 1];
  return {
    ...s,
    typed,
    tiers: s.tiers.slice(0, -1),
    candidates: s.words.filter((w) => w.startsWith(typed)),
    done: null,
    closeCount: removedTier === 'close' ? Math.max(0, s.closeCount - 1) : s.closeCount,
  };
};

/**
 * The UI gives practice credit and XP only when this is true: `next`
 * accepted a letter whose (position, letter) pair was never credited before,
 * so undoing and re-signing the same letter earns nothing, but a corrected
 * letter (a different letter at the same position) does.
 */
export const spellEarns: SpellEarns = (prev, next) => {
  if (next.typed.length <= prev.typed.length) return false;
  const letter = next.typed[next.typed.length - 1];
  return !prev.credited.includes(`${next.typed.length - 1}:${letter}`);
};
