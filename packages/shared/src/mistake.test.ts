import { describe, expect, test } from 'bun:test';
import { MISTAKE_MS, initialMistake, mistakeStep } from './mistake';

const wrong = (now: number) => ({ handSeen: true, matching: false, now });

describe('mistakeStep', () => {
  test('a wrong shape held long enough is a mistake', () => {
    let s = mistakeStep(initialMistake(), wrong(100));
    expect(s).toEqual({ since: 100, mistake: false });
    s = mistakeStep(s, wrong(100 + MISTAKE_MS - 1));
    expect(s.mistake).toBe(false);
    s = mistakeStep(s, wrong(100 + MISTAKE_MS));
    expect(s.mistake).toBe(true);
  });

  test('changing shape on the way to the right sign is not', () => {
    let s = mistakeStep(initialMistake(), wrong(0));
    s = mistakeStep(s, { handSeen: true, matching: true, now: 1000 });
    expect(s).toEqual({ since: null, mistake: false });
    s = mistakeStep(s, wrong(1100));
    s = mistakeStep(s, wrong(2000));
    expect(s.mistake).toBe(false);
  });

  test('an empty frame is not a mistake', () => {
    let s = initialMistake();
    for (const now of [0, 1000, 5000]) s = mistakeStep(s, { handSeen: false, matching: false, now });
    expect(s).toEqual({ since: null, mistake: false });
  });

  test('a mistake stays until the caller starts over', () => {
    let s = mistakeStep(mistakeStep(initialMistake(), wrong(0)), wrong(MISTAKE_MS));
    s = mistakeStep(s, { handSeen: true, matching: true, now: 3000 });
    expect(s).toEqual({ since: null, mistake: true });
    expect(mistakeStep(s, { handSeen: false, matching: false, now: 4000 })).toBe(s);
  });
});
