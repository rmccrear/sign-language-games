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
  EvalReport,
  EvaluateTakes,
  Prediction,
  SampleLabel,
  SampleTake,
  TakeEval,
} from './samples';
import { rankLetters } from './classify';
import { MATCH_THRESHOLD, SIGN_LETTERS } from './hand';
import type { SignLetter } from './hand';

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
      const ranked = rankLetters(frame.landmarks);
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

    const total = take.frames.length;
    const supported = supportedLetters.includes(take.letter);
    const frameHitRate =
      total > 0 && supported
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

    if (predicted !== 'none' && (take.label === 'mistake' || !supported)) {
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
