/** Hand-written checks of docs/learning-strategy.md section 3, independent of the implementation's own tests. */
import { describe, expect, test } from 'bun:test';
import { applyProgressEvent, initialProgress, normalizeProgress } from './progress-logic';
import { addDays, buildReviewQueue, isDue, reviewSummary } from './review';
import type { SignLetter } from './hand';
import type { Progress, ProgressEvent } from './progress';

const DAY = '2026-12-18';
const hit = (letter: SignLetter, source: 'practice' | 'spell' | 'review' = 'practice', exact = true): ProgressEvent =>
  ({ type: 'sign-confirmed', letter, ms: 2000, source, exact });
const run = (p: Progress, today: string, ...es: ProgressEvent[]) => es.reduce((q, e) => applyProgressEvent(q, e, today), p);
const withBoxes = (boxes: Partial<Record<SignLetter, [number, string | null]>>): Progress => {
  const p = initialProgress();
  for (const [l, v] of Object.entries(boxes)) {
    Object.assign(p.deck[l as SignLetter], { mastery: 'practiced', hits: 3, box: v![0], due: v![1] });
  }
  return p;
};
const letters = (p: Progress, today = DAY) => buildReviewQueue(p, today).cards.map((c) => c.letter).join('');

describe('spaced review, as specified', () => {
  test('addDays crosses months, years, leap days and DST', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });

  test('a letter becomes due the moment it is practiced, then follows 1, 3, 7, 14, 30 days', () => {
    let p = run(initialProgress(), DAY, hit('A'), hit('A'));
    expect(p.deck.A.box).toBe(0);
    p = run(p, DAY, hit('A'));
    expect([p.deck.A.box, p.deck.A.due]).toEqual([1, DAY]);
    let today = DAY;
    for (const [box, days] of [[2, 1], [3, 3], [4, 7], [5, 14], [6, 30], [6, 30]] as const) {
      p = run(p, today, { type: 'review-graded', letter: 'A', outcome: 'clean' });
      expect([p.deck.A.box, p.deck.A.due]).toEqual([box, addDays(today, days)]);
      const again = run(p, today, { type: 'review-graded', letter: 'A', outcome: 'clean' });
      expect(again.deck.A).toEqual(p.deck.A); // one move per day
      today = p.deck.A.due!;
    }
  });

  test('a miss keeps the box, a peek drops one, never below 1, and neither gives XP', () => {
    const p = withBoxes({ A: [4, DAY], B: [1, null] });
    const q = run(p, DAY, { type: 'review-graded', letter: 'A', outcome: 'missed' });
    expect([q.deck.A.box, q.deck.A.due, q.xp]).toEqual([4, '2026-12-19', p.xp]);
    const r = run(p, DAY, { type: 'review-graded', letter: 'A', outcome: 'peeked' }, { type: 'review-graded', letter: 'B', outcome: 'peeked' });
    expect([r.deck.A.box, r.deck.A.due]).toEqual([3, '2026-12-19']);
    expect([r.deck.B.box, r.deck.B.due]).toEqual([1, '2026-12-19']);
  });

  test('only exact spelling counts as review; practice, close and review hits leave the schedule alone', () => {
    const p = withBoxes({ A: [2, DAY] });
    expect(run(p, DAY, hit('A', 'spell')).deck.A).toMatchObject({ box: 3, due: '2026-12-21' });
    for (const e of [hit('A', 'spell', false), hit('A', 'practice'), hit('A', 'review')]) {
      expect(run(p, DAY, e).deck.A).toMatchObject({ box: 2, due: DAY });
    }
    // The spelling hit that makes a letter practiced only schedules it.
    const q = run(initialProgress(), DAY, hit('B'), hit('B'), hit('B', 'spell'));
    expect(q.deck.B).toMatchObject({ box: 1, due: DAY });
  });

  test('old saves keep everything and start scheduled', () => {
    const old = { xp: 50, streak: 2, lastPlayed: '2026-12-17', endings: [], deck: {
      A: { mastery: 'fluent', hits: 12, bestMs: 900 }, B: { mastery: 'practiced', hits: 3, bestMs: null },
      C: { mastery: 'seen', hits: 1, bestMs: 1 }, D: { mastery: 'practiced', hits: 4, bestMs: 1, box: 99, due: 'soon' } } };
    const p = normalizeProgress(old);
    expect(p.deck.A).toEqual({ mastery: 'fluent', hits: 12, bestMs: 900, box: 3, due: null });
    expect(p.deck.B).toMatchObject({ box: 2, due: null });
    expect(p.deck.C).toMatchObject({ box: 0, due: null });
    expect(p.deck.D).toMatchObject({ box: 2, due: null });
    expect(p.deck.X).toMatchObject({ mastery: 'new', box: 0, due: null });
    const saved = run(p, DAY, { type: 'review-graded', letter: 'A', outcome: 'clean' });
    expect(normalizeProgress(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
  });

  test('queue: weakest first, at most 6 due, look-alikes side by side, up to 2 partners', () => {
    expect(buildReviewQueue(initialProgress(), DAY)).toEqual({ mode: 'empty', cards: [] });
    // U is weakest; V (not due) joins as its look-alike partner, ungraded.
    const p = withBoxes({ A: [2, DAY], U: [1, DAY], V: [4, '2026-12-30'] });
    expect(buildReviewQueue(p, DAY)).toEqual({ mode: 'due', cards: [
      { letter: 'U', graded: true }, { letter: 'V', graded: false }, { letter: 'A', graded: true } ] });
    const many = withBoxes({ A: [3, null], B: [2, null], C: [2, DAY], D: [2, '2026-12-01'], O: [2, DAY], L: [2, DAY], I: [2, DAY], N: [1, DAY] });
    const q = buildReviewQueue(many, DAY);
    expect(q.cards[0]!.letter).toBe('N');
    expect(q.cards.length).toBeLessThanOrEqual(8);
    expect(new Set(q.cards.map((c) => c.letter)).size).toBe(q.cards.length);
    expect(letters(many)).toBe(letters(many));
    expect(letters(many)).toContain('CO');
  });

  test('nothing due: a free round that records nothing; summary counts days', () => {
    const p = withBoxes({ A: [3, '2026-12-21'], B: [4, '2026-12-25'] });
    expect(buildReviewQueue(p, DAY)).toEqual({ mode: 'free', cards: [{ letter: 'A', graded: false }, { letter: 'B', graded: false }] });
    expect(run(p, DAY, { type: 'review-graded', letter: 'A', outcome: 'peeked' }).deck.A).toEqual(p.deck.A);
    expect(reviewSummary(p, DAY)).toEqual({ dueCount: 0, scheduled: 2, nextInDays: 3 });
    expect(reviewSummary(p, '2027-06-01')).toEqual({ dueCount: 2, scheduled: 2, nextInDays: null });
    expect(reviewSummary(initialProgress(), DAY)).toEqual({ dueCount: 0, scheduled: 0, nextInDays: null });
    expect(isDue(p.deck.A, '2026-12-21')).toBe(true);
    expect(isDue(p.deck.C, DAY)).toBe(false);
  });
});
