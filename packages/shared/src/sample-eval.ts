/**
 * Offline evaluation of signer-captured takes (samples.ts contracts).
 *
 * Re-scores every frame's landmarks with the CURRENT classifier (rankLetters
 * over all SIGN_LETTERS), ignoring the stale per-frame `scores` captured at
 * recording time, then aggregates per take and across the whole batch.
 *
 * Pure: no I/O, no mutation of the inputs.
 */
import type {
  AnyLetter,
  EvalLine,
  EvalReport,
  EvaluateTakes,
  Prediction,
  SampleLabel,
  SampleTake,
  TakeEval,
  TakesToEvalLines,
} from './samples';
import { trueShape } from './camera';
import { rankLetters } from './classify';
import { MATCH_THRESHOLD, MOTION_LETTERS, SIGN_LETTERS } from './hand';
import { initialMotion, motionStep } from './motion';
import type { MotionLetter, SignLetter } from './hand';

type ConfusionRow = Record<Prediction, number>;

type PerLetterAgg = { takes: number; correct: number; accuracy: number };

type FalseAccept = { letter: AnyLetter; label: SampleLabel; predicted: SignLetter };

/** A confusion row always has every column: all SIGN_LETTERS plus 'none', 0-initialized. */
function emptyRow(): ConfusionRow {
  const row = {} as ConfusionRow;
  for (const letter of SIGN_LETTERS) {
    row[letter] = 0;
  }
  row['none'] = 0;
  return row;
}

/** Mean score of one letter across all frames of a take (0 if never scored). */
function meanOf(stats: Map<SignLetter, { sum: number; n: number }>, letter: SignLetter): number {
  const s = stats.get(letter);
  return s && s.n > 0 ? s.sum / s.n : 0;
}

/** The motion letter drawn in a take, if any (the take's own letter wins). */
function motionLetterOf(take: SampleTake): MotionLetter | null {
  const drawn = MOTION_LETTERS.filter((letter) => {
    let state = initialMotion(letter);
    for (const frame of take.frames) {
      state = motionStep(state, { hand: frame.landmarks, now: frame.t });
    }
    return state.phase === 'done';
  });
  return drawn.find((letter) => letter === take.letter) ?? drawn[0] ?? null;
}

export const evaluateTakes: EvaluateTakes = (takes) => {
  const takeEvals: TakeEval[] = [];
  const confusion: Record<string, ConfusionRow> = {};
  const perLetter: Record<string, PerLetterAgg> = {};
  const falseAccepts: FalseAccept[] = [];

  const supportedLetters = SIGN_LETTERS as readonly string[];
  // 'none' is checked first so that on a count tie it wins (conservative).
  const candidates: readonly Prediction[] = ['none', ...SIGN_LETTERS];

  for (const take of takes) {
    const counts = new Map<Prediction, number>();
    const letterStats = new Map<SignLetter, { sum: number; n: number }>();
    const topScores: number[] = [];
    const framePreds: Prediction[] = [];

    for (const frame of take.frames) {
      // Re-score with the current classifier; the stored frame.scores are stale.
      const ranked = rankLetters(trueShape(frame.landmarks));
      for (const s of ranked) {
        const stats = letterStats.get(s.letter) ?? { sum: 0, n: 0 };
        stats.sum += s.score;
        stats.n += 1;
        letterStats.set(s.letter, stats);
      }

      const top = ranked[0];
      topScores.push(top ? top.score : 0);

      const pred: Prediction = top && top.score >= MATCH_THRESHOLD ? top.letter : 'none';
      framePreds.push(pred);
      counts.set(pred, (counts.get(pred) ?? 0) + 1);
    }

    // Majority prediction. Ties: 'none' is preferred; tied letters are broken
    // by the higher mean score of that letter across all frames.
    let predicted: Prediction = 'none';
    let bestCount = -1;
    for (const cand of candidates) {
      const count = counts.get(cand) ?? 0;
      if (count === 0) continue;
      if (count > bestCount) {
        bestCount = count;
        predicted = cand;
      } else if (count === bestCount && predicted !== 'none' && cand !== 'none') {
        if (meanOf(letterStats, cand) > meanOf(letterStats, predicted)) {
          predicted = cand;
        }
      }
    }

    // A completed J or Z stroke beats the still shape it was drawn with.
    const drawn = motionLetterOf(take);
    if (drawn !== null) predicted = drawn;

    const total = take.frames.length;
    const supported = supportedLetters.includes(take.letter);
    const frameHitRate = drawn !== null
      ? Number(drawn === take.letter)
      : total > 0 && supported
        ? framePreds.filter((p) => p === take.letter).length / total
        : 0;
    const meanTopScore =
      total > 0 ? topScores.reduce((acc, s) => acc + s, 0) / total : 0;

    takeEvals.push({
      letter: take.letter,
      label: take.label,
      predicted,
      frameHitRate,
      meanTopScore,
    });

    if (take.label === 'good') {
      const row = confusion[take.letter] ?? emptyRow();
      row[predicted] = (row[predicted] ?? 0) + 1;
      confusion[take.letter] = row;

      const agg = perLetter[take.letter] ?? { takes: 0, correct: 0, accuracy: 0 };
      agg.takes += 1;
      if (predicted === take.letter) agg.correct += 1;
      agg.accuracy = agg.correct / agg.takes;
      perLetter[take.letter] = agg;
    }

    if (predicted !== 'none' && (take.label !== 'good' || !supported)) {
      falseAccepts.push({ letter: take.letter, label: take.label, predicted });
    }
  }

  const report: EvalReport = {
    takes: takeEvals,
    confusion,
    perLetter,
    falseAccepts,
  };
  return report;
};

/**
 * Convert takes to eval-classifier lines (one line per kept frame). Pure.
 *
 * `every` is clamped to an integer >= 1 and frame 0 is always kept; 'mistake'
 * takes are dropped unless `includeMistakes` is set. The take id used in `file`
 * comes from `take.id` when it is a non-empty string, else
 * `${signerId ?? 'anon'}-${startedAt}`.
 */
export const takesToEvalLines: TakesToEvalLines = (takes, opts) => {
  const every = Math.max(1, Math.floor(opts?.every ?? 5));
  const includeMistakes = opts?.includeMistakes ?? false;
  const notSignOnly = opts?.notSignOnly ?? false;
  const split = opts?.split ?? 'contribute';
  const lines: EvalLine[] = [];

  for (const take of takes) {
    if (notSignOnly ? take.label !== 'not-sign' : take.label === 'not-sign') continue;
    if (!includeMistakes && take.label === 'mistake') continue;

    const signer = take.signerId ?? 'anon';
    const source = take.source === 'simulated' ? `${signer}:sim` : signer;
    const id = take.id;
    const takeId = typeof id === 'string' && id !== '' ? id : `${signer}-${take.startedAt}`;

    for (let i = 0; i < take.frames.length; i++) {
      if (i % every !== 0) continue;
      const frame = take.frames[i];
      if (!frame) continue;
      lines.push({
        split,
        letter: take.letter,
        file: `${takeId}#${i}`,
        source,
        handedness: frame.handedness ?? '',
        score: null,
        // True proportions, like the square photos the classifier is tuned on.
        landmarks: trueShape(frame.landmarks).map((p): [number, number, number] => [p.x, p.y, p.z]),
      });
    }
  }

  return lines;
};
