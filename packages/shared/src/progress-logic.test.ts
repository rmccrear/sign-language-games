import { describe, expect, test } from 'bun:test';
import {
  applyProgressEvent,
  initialProgress,
  isPackUnlocked,
  levelFromXp,
  normalizeProgress,
  signPhase,
  unlockedLetters,
} from './progress-logic';
import { XP, MASTERY_HITS, type Progress, type SignRecord } from './progress';
import { SIGN_LETTERS, type SignLetter } from './hand';
import { addDays } from './review';
import { LESSONS, lessonsInPack } from './lessons';

const TODAY = '2024-06-10';

function withLastPlayed(p: Progress, lastPlayed: string | null, streak = 3): Progress {
  return { ...p, lastPlayed, streak };
}

describe('initialProgress', () => {
  test('fresh state', () => {
    const p = initialProgress();
    expect(p.xp).toBe(0);
    expect(p.streak).toBe(0);
    expect(p.lastPlayed).toBeNull();
    expect(p.endings).toEqual([]);
    for (const letter of ['A', 'B', 'C', 'D'] as SignLetter[]) {
      expect(p.deck[letter]).toEqual({ mastery: 'new', hits: 0, bestMs: null, box: 0, due: null });
    }
  });

  test('returns a fresh object each call', () => {
    const a = initialProgress();
    const b = initialProgress();
    expect(a).not.toBe(b);
    expect(a.deck).not.toBe(b.deck);
  });
});

describe('streak', () => {
  test('first ever event starts streak at 1', () => {
    const out = applyProgressEvent(initialProgress(), { type: 'story-choice', sceneId: 's1', letter: 'A' }, TODAY);
    expect(out.streak).toBe(1);
    expect(out.lastPlayed).toBe(TODAY);
  });

  test('same day keeps streak', () => {
    const p = withLastPlayed(initialProgress(), TODAY, 4);
    const out = applyProgressEvent(p, { type: 'story-choice', sceneId: 's1', letter: 'A' }, TODAY);
    expect(out.streak).toBe(4);
  });

  test('yesterday increments streak', () => {
    const p = withLastPlayed(initialProgress(), '2024-06-09', 4);
    const out = applyProgressEvent(p, { type: 'story-choice', sceneId: 's1', letter: 'A' }, TODAY);
    expect(out.streak).toBe(5);
  });

  test('gap resets streak to 1', () => {
    const p = withLastPlayed(initialProgress(), '2024-06-07', 4);
    const out = applyProgressEvent(p, { type: 'story-choice', sceneId: 's1', letter: 'A' }, TODAY);
    expect(out.streak).toBe(1);
  });

  test('month boundary: Jan 31 then Feb 1 counts as yesterday', () => {
    const p = withLastPlayed(initialProgress(), '2024-01-31', 2);
    const out = applyProgressEvent(p, { type: 'story-choice', sceneId: 's1', letter: 'A' }, '2024-02-01');
    expect(out.streak).toBe(3);
  });

  test('month boundary: Feb 28 then Feb 29 (leap year) counts as yesterday', () => {
    const p = withLastPlayed(initialProgress(), '2024-02-28', 1);
    const out = applyProgressEvent(p, { type: 'story-choice', sceneId: 's1', letter: 'A' }, '2024-02-29');
    expect(out.streak).toBe(2);
  });

  test('year boundary: Dec 31 then Jan 1 counts as yesterday', () => {
    const p = withLastPlayed(initialProgress(), '2023-12-31', 7);
    const out = applyProgressEvent(p, { type: 'story-choice', sceneId: 's1', letter: 'A' }, '2024-01-01');
    expect(out.streak).toBe(8);
  });
});

describe('lesson-viewed', () => {
  test('awards xp and new -> seen', () => {
    const out = applyProgressEvent(initialProgress(), { type: 'lesson-viewed', letter: 'B' }, TODAY);
    expect(out.xp).toBe(XP.lessonViewed);
    expect(out.deck.B.mastery).toBe('seen');
    expect(out.deck.B.hits).toBe(0);
    expect(out.deck.A.mastery).toBe('new');
  });

  test('does not downgrade higher mastery', () => {
    const p = initialProgress();
    const q: Progress = {
      ...p,
      deck: { ...p.deck, C: { mastery: 'fluent', hits: 20, bestMs: 500, box: 5, due: '2024-06-20' } },
    };
    const out = applyProgressEvent(q, { type: 'lesson-viewed', letter: 'C' }, TODAY);
    expect(out.deck.C.mastery).toBe('fluent');
    expect(out.deck.C.box).toBe(5);
  });
});

describe('sign-confirmed', () => {
  test('awards xp, counts hit, records best time, at least seen', () => {
    const out = applyProgressEvent(initialProgress(), { type: 'sign-confirmed', letter: 'A', ms: 2000, source: 'practice' }, TODAY);
    expect(out.xp).toBe(XP.signConfirmed);
    expect(out.deck.A.hits).toBe(1);
    expect(out.deck.A.bestMs).toBe(2000);
    expect(out.deck.A.mastery).toBe('seen');
  });

  test('fast sign bonus under 1500ms', () => {
    const out = applyProgressEvent(initialProgress(), { type: 'sign-confirmed', letter: 'A', ms: 1499, source: 'practice' }, TODAY);
    expect(out.xp).toBe(XP.signConfirmed + XP.fastSignBonus);
  });

  test('no fast bonus at exactly 1500ms', () => {
    const out = applyProgressEvent(initialProgress(), { type: 'sign-confirmed', letter: 'A', ms: 1500, source: 'practice' }, TODAY);
    expect(out.xp).toBe(XP.signConfirmed);
  });

  test('bestMs is the minimum', () => {
    let p = applyProgressEvent(initialProgress(), { type: 'sign-confirmed', letter: 'A', ms: 2000, source: 'practice' }, TODAY);
    p = applyProgressEvent(p, { type: 'sign-confirmed', letter: 'A', ms: 900, source: 'practice' }, TODAY);
    p = applyProgressEvent(p, { type: 'sign-confirmed', letter: 'A', ms: 1200, source: 'practice' }, TODAY);
    expect(p.deck.A.bestMs).toBe(900);
    expect(p.deck.A.hits).toBe(3);
  });

  test('mastery ladder from hits', () => {
    let p = initialProgress();
    for (let i = 1; i <= MASTERY_HITS.fluent; i++) {
      p = applyProgressEvent(p, { type: 'sign-confirmed', letter: 'D', ms: 2000, source: 'story' }, TODAY);
      if (i < MASTERY_HITS.practiced) expect(p.deck.D.mastery).toBe('seen');
      else if (i < MASTERY_HITS.fluent) expect(p.deck.D.mastery).toBe('practiced');
      else expect(p.deck.D.mastery).toBe('fluent');
    }
    expect(p.deck.D.mastery).toBe('fluent');
    expect(p.deck.D.hits).toBe(MASTERY_HITS.fluent);
  });
});

describe('sign-confirmed close (exact: false)', () => {
  test('awards XP.closeSign and leaves hits, mastery and bestMs alone', () => {
    const base = initialProgress();
    const record: SignRecord = { mastery: 'practiced', hits: 5, bestMs: 1600, box: 2, due: TODAY };
    const p: Progress = { ...base, deck: { ...base.deck, T: record } };
    const out = applyProgressEvent(
      p,
      { type: 'sign-confirmed', letter: 'T', ms: 800, source: 'practice', exact: false },
      TODAY,
    );
    expect(out.xp).toBe(p.xp + XP.closeSign);
    expect(out.deck.T).toEqual(record);
  });

  test('no fast bonus even under 1500ms', () => {
    const out = applyProgressEvent(
      initialProgress(),
      { type: 'sign-confirmed', letter: 'S', ms: 700, source: 'spell', exact: false },
      TODAY,
    );
    expect(out.xp).toBe(XP.closeSign);
  });

  test("close sign on a 'new' letter makes it 'seen'", () => {
    const out = applyProgressEvent(
      initialProgress(),
      { type: 'sign-confirmed', letter: 'E', ms: 2000, source: 'practice', exact: false },
      TODAY,
    );
    expect(out.deck.E).toEqual({ mastery: 'seen', hits: 0, bestMs: null, box: 0, due: null });
  });

  test('exact: true behaves exactly like the old exact confirmation', () => {
    const out = applyProgressEvent(
      initialProgress(),
      { type: 'sign-confirmed', letter: 'A', ms: 1200, source: 'practice', exact: true },
      TODAY,
    );
    expect(out.xp).toBe(XP.signConfirmed + XP.fastSignBonus);
    expect(out.deck.A.hits).toBe(1);
    expect(out.deck.A.bestMs).toBe(1200);
    expect(out.deck.A.mastery).toBe('seen');
  });
});

describe('spaced review schedule', () => {
  const scheduledRecord = (box: number, due: string | null): SignRecord => ({
    mastery: 'practiced',
    hits: MASTERY_HITS.practiced,
    bestMs: 2000,
    box,
    due,
  });
  const withRecord = (letter: SignLetter, record: SignRecord): Progress => {
    const base = initialProgress();
    return { ...base, deck: { ...base.deck, [letter]: record } };
  };

  test('the exact hit that makes a letter practiced schedules it: box 1, due today', () => {
    let p = initialProgress();
    for (let i = 1; i < MASTERY_HITS.practiced; i++) {
      p = applyProgressEvent(p, { type: 'sign-confirmed', letter: 'A', ms: 2000, source: 'practice' }, TODAY);
      expect([p.deck.A.box, p.deck.A.due]).toEqual([0, null]);
    }
    p = applyProgressEvent(p, { type: 'sign-confirmed', letter: 'A', ms: 2000, source: 'practice' }, TODAY);
    expect([p.deck.A.box, p.deck.A.due]).toEqual([1, TODAY]);
  });

  test('an exact spell of a due letter applies the clean rule; other sources leave the schedule alone', () => {
    const p = withRecord('A', scheduledRecord(2, TODAY));
    const q = applyProgressEvent(p, { type: 'sign-confirmed', letter: 'A', ms: 2000, source: 'spell' }, TODAY);
    expect([q.deck.A.box, q.deck.A.due]).toEqual([3, addDays(TODAY, 3)]);
    for (const source of ['practice', 'story', 'review'] as const) {
      const r = applyProgressEvent(p, { type: 'sign-confirmed', letter: 'A', ms: 2000, source }, TODAY);
      expect([r.deck.A.box, r.deck.A.due]).toEqual([2, TODAY]);
    }
  });

  test('review-graded: clean up, peeked down (never below 1), missed keeps the box; no xp; ignored unless due', () => {
    const p = withRecord('A', scheduledRecord(4, TODAY));
    const clean = applyProgressEvent(p, { type: 'review-graded', letter: 'A', outcome: 'clean' }, TODAY);
    expect([clean.deck.A.box, clean.deck.A.due, clean.xp]).toEqual([5, addDays(TODAY, 14), p.xp]);
    const peeked = applyProgressEvent(p, { type: 'review-graded', letter: 'A', outcome: 'peeked' }, TODAY);
    expect([peeked.deck.A.box, peeked.deck.A.due]).toEqual([3, addDays(TODAY, 1)]);
    const missed = applyProgressEvent(p, { type: 'review-graded', letter: 'A', outcome: 'missed' }, TODAY);
    expect([missed.deck.A.box, missed.deck.A.due]).toEqual([4, addDays(TODAY, 1)]);
    const atBox1 = applyProgressEvent(
      withRecord('B', scheduledRecord(1, TODAY)),
      { type: 'review-graded', letter: 'B', outcome: 'peeked' },
      TODAY,
    );
    expect([atBox1.deck.B.box, atBox1.deck.B.due]).toEqual([1, addDays(TODAY, 1)]);
    // Not due: ignored, so a letter moves at most one box a day.
    const future = withRecord('C', scheduledRecord(3, '2024-06-20'));
    const ignored = applyProgressEvent(future, { type: 'review-graded', letter: 'C', outcome: 'clean' }, TODAY);
    expect(ignored.deck.C).toEqual(future.deck.C);
  });

  test('normalizeProgress keeps valid box/due and repairs the rest', () => {
    const raw = {
      xp: 0,
      streak: 0,
      lastPlayed: null,
      endings: [],
      deck: {
        A: { mastery: 'practiced', hits: 3, bestMs: null, box: 4, due: '2024-06-20' },
        B: { mastery: 'practiced', hits: 3, bestMs: null, box: 0, due: '2024-06-20' },
        C: { mastery: 'fluent', hits: 10, bestMs: null },
        D: { mastery: 'seen', hits: 1, bestMs: null, box: 2, due: 'tomorrow' },
      },
    };
    const p = normalizeProgress(raw);
    expect(p.deck.A).toEqual({ mastery: 'practiced', hits: 3, bestMs: null, box: 4, due: '2024-06-20' });
    expect(p.deck.B).toEqual({ mastery: 'practiced', hits: 3, bestMs: null, box: 2, due: null });
    expect(p.deck.C).toEqual({ mastery: 'fluent', hits: 10, bestMs: null, box: 3, due: null });
    expect(p.deck.D).toEqual({ mastery: 'seen', hits: 1, bestMs: null, box: 2, due: null });
  });
});

describe('spell-peeked', () => {
  const scheduledRecord = (box: number, due: string | null): SignRecord => ({
    mastery: 'practiced',
    hits: MASTERY_HITS.practiced,
    bestMs: 2000,
    box,
    due,
  });
  const withRecord = (letter: SignLetter, record: SignRecord): Progress => {
    const base = initialProgress();
    return { ...base, xp: 40, deck: { ...base.deck, [letter]: record } };
  };

  test('box 3 and due in 10 days: one box down, due tomorrow, xp unchanged', () => {
    const p = withRecord('A', scheduledRecord(3, addDays(TODAY, 10)));
    const out = applyProgressEvent(p, { type: 'spell-peeked', letter: 'A' }, TODAY);
    expect([out.deck.A.box, out.deck.A.due]).toEqual([2, addDays(TODAY, 1)]);
    expect(out.xp).toBe(p.xp);
  });

  test('box 1 stays 1, due tomorrow', () => {
    const p = withRecord('B', scheduledRecord(1, addDays(TODAY, 10)));
    const out = applyProgressEvent(p, { type: 'spell-peeked', letter: 'B' }, TODAY);
    expect([out.deck.B.box, out.deck.B.due]).toEqual([1, addDays(TODAY, 1)]);
  });

  test('box 0 (not scheduled): the record is unchanged', () => {
    const record: SignRecord = { mastery: 'seen', hits: 1, bestMs: 2000, box: 0, due: null };
    const p = withRecord('C', record);
    const out = applyProgressEvent(p, { type: 'spell-peeked', letter: 'C' }, TODAY);
    expect(out.deck.C).toEqual(record);
    expect(out.xp).toBe(p.xp);
  });

  test('a second spell-peeked on the same day changes nothing', () => {
    const p = withRecord('D', scheduledRecord(3, addDays(TODAY, 10)));
    const first = applyProgressEvent(p, { type: 'spell-peeked', letter: 'D' }, TODAY);
    expect([first.deck.D.box, first.deck.D.due]).toEqual([2, addDays(TODAY, 1)]);
    const second = applyProgressEvent(first, { type: 'spell-peeked', letter: 'D' }, TODAY);
    expect(second.deck.D).toEqual(first.deck.D);
  });

  test('a letter due today moves one box down, due tomorrow', () => {
    const p = withRecord('E', scheduledRecord(4, TODAY));
    const out = applyProgressEvent(p, { type: 'spell-peeked', letter: 'E' }, TODAY);
    expect([out.deck.E.box, out.deck.E.due]).toEqual([3, addDays(TODAY, 1)]);
  });

  test('an overdue letter (box 3, due 5 days ago) moves one box down, due tomorrow', () => {
    const p = withRecord('G', scheduledRecord(3, addDays(TODAY, -5)));
    const out = applyProgressEvent(p, { type: 'spell-peeked', letter: 'G' }, TODAY);
    expect([out.deck.G.box, out.deck.G.due]).toEqual([2, addDays(TODAY, 1)]);
  });

  test('box 1 due today (newly practiced) stays box 1, due tomorrow', () => {
    const p = withRecord('H', scheduledRecord(1, TODAY));
    const out = applyProgressEvent(p, { type: 'spell-peeked', letter: 'H' }, TODAY);
    expect([out.deck.H.box, out.deck.H.due]).toEqual([1, addDays(TODAY, 1)]);
  });

  test('a letter due exactly tomorrow (box 3) is unchanged', () => {
    const p = withRecord('I', scheduledRecord(3, addDays(TODAY, 1)));
    const out = applyProgressEvent(p, { type: 'spell-peeked', letter: 'I' }, TODAY);
    expect(out.deck.I).toEqual(p.deck.I);
    expect(out.xp).toBe(p.xp);
  });

  test('peek then sign on an overdue letter: the sign is not a clean review', () => {
    const p = withRecord('J', scheduledRecord(3, addDays(TODAY, -5)));
    const peeked = applyProgressEvent(p, { type: 'spell-peeked', letter: 'J' }, TODAY);
    expect([peeked.deck.J.box, peeked.deck.J.due]).toEqual([2, addDays(TODAY, 1)]);
    const signed = applyProgressEvent(
      peeked,
      { type: 'sign-confirmed', letter: 'J', ms: 2000, source: 'spell' },
      TODAY,
    );
    // After the peek the letter is due tomorrow, so the sign is not a clean
    // review: box 2, due tomorrow (not box 4).
    expect([signed.deck.J.box, signed.deck.J.due]).toEqual([2, addDays(TODAY, 1)]);
    // Without the peek the same sign counts as a clean review: box 4.
    const direct = applyProgressEvent(
      p,
      { type: 'sign-confirmed', letter: 'J', ms: 2000, source: 'spell' },
      TODAY,
    );
    expect([direct.deck.J.box, direct.deck.J.due]).toEqual([4, addDays(TODAY, 7)]);
  });

  test('the input progress is not mutated', () => {
    const record = scheduledRecord(3, addDays(TODAY, 10));
    const p = withRecord('F', record);
    const snapshot = JSON.parse(JSON.stringify(p));
    const out = applyProgressEvent(p, { type: 'spell-peeked', letter: 'F' }, TODAY);
    expect(p).toEqual(snapshot);
    expect(out.deck.F).not.toBe(p.deck.F);
    expect(out.deck.F).not.toEqual(p.deck.F);
  });
});

describe('word-spelled', () => {
  test('every letter exact (closeCount 0) earns the full wordSpelled xp', () => {
    const out = applyProgressEvent(
      initialProgress(),
      { type: 'word-spelled', word: 'CAT', closeCount: 0 },
      TODAY,
    );
    expect(out.xp).toBe(XP.wordSpelled);
  });

  test('two close letters deduct the per-letter penalty', () => {
    const out = applyProgressEvent(
      initialProgress(),
      { type: 'word-spelled', word: 'DOG', closeCount: 2 },
      TODAY,
    );
    expect(out.xp).toBe(XP.wordSpelled - 2 * XP.wordCloseLetterPenalty);
  });

  test('nine close letters floor the award at wordSpelledMin', () => {
    const out = applyProgressEvent(
      initialProgress(),
      { type: 'word-spelled', word: 'GOLDFISH', closeCount: 9 },
      TODAY,
    );
    expect(out.xp).toBe(XP.wordSpelledMin);
  });

  test('deck is unchanged by a word-spelled event', () => {
    const p = initialProgress();
    const out = applyProgressEvent(p, { type: 'word-spelled', word: 'CAT', closeCount: 1 }, TODAY);
    expect(out.deck).toEqual(p.deck);
  });
});

describe('story-choice', () => {
  test('awards xp', () => {
    const out = applyProgressEvent(initialProgress(), { type: 'story-choice', sceneId: 's1', letter: 'A' }, TODAY);
    expect(out.xp).toBe(XP.storyChoice);
  });
});

describe('ending-reached', () => {
  test('new ending awards xp and is recorded once', () => {
    const p = initialProgress();
    const out = applyProgressEvent(p, { type: 'ending-reached', sceneId: 'end-happy' }, TODAY);
    expect(out.xp).toBe(XP.newEnding);
    expect(out.endings).toEqual(['end-happy']);
  });

  test('duplicate ending awards nothing and is not duplicated', () => {
    let p = applyProgressEvent(initialProgress(), { type: 'ending-reached', sceneId: 'end-happy' }, TODAY);
    p = applyProgressEvent(p, { type: 'story-choice', sceneId: 's1', letter: 'A' }, TODAY);
    const out = applyProgressEvent(p, { type: 'ending-reached', sceneId: 'end-happy' }, TODAY);
    expect(out.xp).toBe(p.xp);
    expect(out.endings).toEqual(['end-happy']);
  });
});

describe('levelFromXp', () => {
  test('level 1 at 0 xp with 100 needed for level 2', () => {
    expect(levelFromXp(0)).toEqual({ level: 1, intoLevel: 0, forNext: 100 });
  });

  test('level 2 exactly at 100 xp', () => {
    expect(levelFromXp(100)).toEqual({ level: 2, intoLevel: 0, forNext: 200 });
  });

  test('level 3 exactly at 300 xp', () => {
    expect(levelFromXp(300)).toEqual({ level: 3, intoLevel: 0, forNext: 300 });
  });

  test('mid-level values', () => {
    expect(levelFromXp(99)).toEqual({ level: 1, intoLevel: 99, forNext: 1 });
    expect(levelFromXp(250)).toEqual({ level: 2, intoLevel: 150, forNext: 50 });
    expect(levelFromXp(599)).toEqual({ level: 3, intoLevel: 299, forNext: 1 });
  });

  test('level 4 exactly at 600 xp (100*n*(n+1)/2 cumulative)', () => {
    expect(levelFromXp(600)).toEqual({ level: 4, intoLevel: 0, forNext: 400 });
  });
});

describe('signPhase', () => {
  test('new -> 1', () => {
    const record: SignRecord = { mastery: 'new', hits: 0, bestMs: null, box: 0, due: null };
    expect(signPhase(record)).toBe(1);
  });

  test('seen -> 1', () => {
    const record: SignRecord = { mastery: 'seen', hits: 1, bestMs: 2000, box: 0, due: null };
    expect(signPhase(record)).toBe(1);
  });

  test('practiced -> 2', () => {
    const record: SignRecord = { mastery: 'practiced', hits: 3, bestMs: 1500, box: 1, due: null };
    expect(signPhase(record)).toBe(2);
  });

  test('fluent -> 2', () => {
    const record: SignRecord = { mastery: 'fluent', hits: 10, bestMs: 800, box: 2, due: null };
    expect(signPhase(record)).toBe(2);
  });

  test('integration: sign-confirmed events graduate letter B to phase 2 at the practiced threshold', () => {
    let p = initialProgress();
    for (let i = 1; i <= MASTERY_HITS.practiced; i++) {
      p = applyProgressEvent(
        p,
        { type: 'sign-confirmed', letter: 'B', ms: 2000, source: 'practice' },
        TODAY,
      );
      if (i < MASTERY_HITS.practiced) {
        expect(signPhase(p.deck.B)).toBe(1);
      } else {
        expect(signPhase(p.deck.B)).toBe(2);
      }
    }
  });
});

describe('immutability', () => {
  function deepFreeze<T>(value: T): T {
    if (value && typeof value === 'object') {
      Object.freeze(value);
      for (const key of Object.keys(value as Record<string, unknown>)) {
        deepFreeze((value as Record<string, unknown>)[key]);
      }
    }
    return value;
  }

  test('input progress is never mutated (deep frozen)', () => {
    const events: Parameters<typeof applyProgressEvent>[1][] = [
      { type: 'lesson-viewed', letter: 'A' },
      { type: 'sign-confirmed', letter: 'B', ms: 800, source: 'practice' },
      { type: 'story-choice', sceneId: 's1', letter: 'C' },
      { type: 'ending-reached', sceneId: 'e1' },
      { type: 'review-graded', letter: 'D', outcome: 'clean' },
      { type: 'spell-peeked', letter: 'A' },
    ];
    for (const e of events) {
      const p = withLastPlayed(initialProgress(), '2024-06-09', 2);
      deepFreeze(p);
      const snapshot = JSON.parse(JSON.stringify(p));
      const out = applyProgressEvent(p, e, TODAY);
      expect(p).toEqual(snapshot);
      expect(out).not.toBe(p);
      expect(out.deck).not.toBe(p.deck);
      expect(out.deck.A).not.toBe(p.deck.A);
      expect(out.endings).not.toBe(p.endings);
    }
  });

  test('no shared mutable structure: new deck, copied records, new endings array', () => {
    const p = initialProgress();
    const out = applyProgressEvent(p, { type: 'sign-confirmed', letter: 'A', ms: 1200, source: 'practice' }, TODAY);
    expect(out.deck).not.toBe(p.deck);
    expect(out.deck.A).not.toBe(p.deck.A);
    expect(out.deck.B).not.toBe(p.deck.B);
    expect(out.deck.B).toEqual(p.deck.B);
    expect(out.endings).not.toBe(p.endings);
    expect(out.endings).toEqual(p.endings);
  });
});

describe('normalizeProgress', () => {
  test('starts fresh when xp or streak is negative, fractional or not finite', () => {
    for (const bad of [-5, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '10']) {
      expect(normalizeProgress({ ...initialProgress(), xp: bad })).toEqual(initialProgress());
      expect(normalizeProgress({ ...initialProgress(), streak: bad })).toEqual(initialProgress());
    }
  });

  test('drops a letter record with impossible hits or best time, keeping the rest', () => {
    const saved = initialProgress();
    const good: SignRecord = { mastery: 'seen', hits: 2, bestMs: 900, box: 0, due: null };
    const raw = {
      ...saved,
      xp: 40,
      deck: { ...saved.deck, A: good, B: { ...good, hits: -1 }, C: { ...good, bestMs: -20 }, D: { ...good, hits: 2.5 } },
    };
    const p = normalizeProgress(raw);
    expect(p.xp).toBe(40);
    expect(p.deck.A).toEqual(good);
    for (const letter of ['B', 'C', 'D'] as const) expect(p.deck[letter]).toEqual(saved.deck[letter]);
  });

  test('old A-D-only save keeps its records and xp, gains fresh records for O L I Y F G', () => {
    const old = {
      xp: 120,
      streak: 2,
      lastPlayed: '2024-06-09',
      deck: {
        A: { mastery: 'fluent', hits: 12, bestMs: 700 },
        B: { mastery: 'practiced', hits: 3, bestMs: 1600 },
        C: { mastery: 'seen', hits: 1, bestMs: null },
        D: { mastery: 'new', hits: 0, bestMs: null },
      },
      endings: ['end-a'],
    };
    const p = normalizeProgress(old);
    expect(p.xp).toBe(120);
    expect(p.streak).toBe(2);
    expect(p.lastPlayed).toBe('2024-06-09');
    expect(p.endings).toEqual(['end-a']);
    expect(p.deck.A).toEqual({ mastery: 'fluent', hits: 12, bestMs: 700, box: 3, due: null });
    expect(p.deck.B).toEqual({ mastery: 'practiced', hits: 3, bestMs: 1600, box: 2, due: null });
    expect(p.deck.C).toEqual({ mastery: 'seen', hits: 1, bestMs: null, box: 0, due: null });
    expect(p.deck.D).toEqual({ mastery: 'new', hits: 0, bestMs: null, box: 0, due: null });
    for (const letter of ['O', 'L', 'I', 'Y', 'F', 'G'] as SignLetter[]) {
      expect(p.deck[letter]).toEqual({ mastery: 'new', hits: 0, bestMs: null, box: 0, due: null });
    }
  });

  test('garbage inputs return a fresh initialProgress()', () => {
    const garbage: unknown[] = [null, 42, 'x', {}, [], undefined];
    for (const raw of garbage) {
      expect(normalizeProgress(raw)).toEqual(initialProgress());
    }
  });

  test('a deck record with a bad mastery string is replaced by a fresh one', () => {
    const raw = {
      xp: 10,
      streak: 1,
      lastPlayed: null,
      deck: {
        A: { mastery: 'wizard', hits: 4, bestMs: 900 },
        B: { mastery: 'seen', hits: 'lots', bestMs: 900 },
      },
      endings: [],
    };
    const p = normalizeProgress(raw);
    expect(p.deck.A).toEqual({ mastery: 'new', hits: 0, bestMs: null, box: 0, due: null });
    expect(p.deck.B).toEqual({ mastery: 'new', hits: 0, bestMs: null, box: 0, due: null });
    expect(p.xp).toBe(10);
  });

  test('endings drops non-strings', () => {
    const raw = {
      xp: 5,
      streak: 1,
      lastPlayed: '2024-06-10',
      deck: {},
      endings: ['end-a', 7, null, 'end-b', { scene: 'x' }],
    };
    const p = normalizeProgress(raw);
    expect(p.endings).toEqual(['end-a', 'end-b']);
  });

  test('non-string lastPlayed becomes null', () => {
    const p = normalizeProgress({ xp: 0, streak: 0, lastPlayed: 12345, deck: {}, endings: [] });
    expect(p.lastPlayed).toBeNull();
  });
});

describe('lessonsInPack', () => {
  test('pack 0 letters are A B C D', () => {
    expect(lessonsInPack(0).map((l) => l.letter)).toEqual(['A', 'B', 'C', 'D']);
  });

  test('pack 1 letters are O L I Y F G', () => {
    expect(lessonsInPack(1).map((l) => l.letter)).toEqual(['O', 'L', 'I', 'Y', 'F', 'G']);
  });

  test('pack 2 letters are T S E', () => {
    expect(lessonsInPack(2).map((l) => l.letter)).toEqual(['T', 'S', 'E']);
  });

  test('unknown pack is empty', () => {
    expect(lessonsInPack(9)).toEqual([]);
  });

  test('every SIGN_LETTERS letter has exactly one lesson in LESSONS', () => {
    for (const letter of SIGN_LETTERS) {
      expect(LESSONS.filter((l) => l.letter === letter)).toHaveLength(1);
    }
    expect(LESSONS).toHaveLength(SIGN_LETTERS.length);
  });
});

describe('packs', () => {
  function confirmHits(p: Progress, letter: SignLetter, n: number): Progress {
    let out = p;
    for (let i = 0; i < n; i++) {
      out = applyProgressEvent(
        out,
        { type: 'sign-confirmed', letter, ms: 2000, source: 'practice' },
        TODAY,
      );
    }
    return out;
  }

  test('fresh progress: pack 0 unlocked, pack 1 and unknown pack 99 locked', () => {
    const p = initialProgress();
    expect(isPackUnlocked(p, 0)).toBe(true);
    expect(isPackUnlocked(p, 1)).toBe(false);
    expect(isPackUnlocked(p, 99)).toBe(false);
    expect(unlockedLetters(p)).toEqual(['A', 'B', 'C', 'D']);
  });

  test('A, B, C practiced but D not: pack 1 still locked', () => {
    let p = initialProgress();
    for (const letter of ['A', 'B', 'C'] as SignLetter[]) {
      p = confirmHits(p, letter, MASTERY_HITS.practiced);
      expect(signPhase(p.deck[letter])).toBe(2);
    }
    expect(signPhase(p.deck.D)).toBe(1);
    expect(isPackUnlocked(p, 1)).toBe(false);
    expect(unlockedLetters(p)).toEqual(['A', 'B', 'C', 'D']);
  });

  test('also practicing D unlocks pack 1 and adds its letters in SIGN_LETTERS order', () => {
    let p = initialProgress();
    for (const letter of ['A', 'B', 'C', 'D'] as SignLetter[]) {
      p = confirmHits(p, letter, MASTERY_HITS.practiced);
    }
    expect(isPackUnlocked(p, 1)).toBe(true);
    expect(unlockedLetters(p)).toEqual(['A', 'B', 'C', 'D', 'O', 'L', 'I', 'Y', 'F', 'G']);
  });

  test('pack-0 letters all fluent: pack 1 unlocked', () => {
    const base = initialProgress();
    const fluent: SignRecord = { mastery: 'fluent', hits: MASTERY_HITS.fluent, bestMs: 900, box: 3, due: null };
    const p: Progress = {
      ...base,
      deck: { ...base.deck, A: fluent, B: fluent, C: fluent, D: fluent },
    };
    expect(isPackUnlocked(p, 1)).toBe(true);
    expect(unlockedLetters(p)).toEqual(['A', 'B', 'C', 'D', 'O', 'L', 'I', 'Y', 'F', 'G']);
  });
});
