#!/usr/bin/env bun
/**
 * Evaluate the shared rule-based classifier on real hand landmarks.
 *
 * Usage: bun scripts/eval-classifier.ts <file.jsonl> [more.jsonl ...] [--json out.json]
 *
 * Each JSONL line:
 * {"split","letter","file","source","handedness","score","landmarks":[[x,y,z] x21]}
 */
import { readFileSync, writeFileSync } from 'node:fs';
import {
  LM,
  MATCH_THRESHOLD,
  STILL_LETTERS,
  rankLetters,
  scoreLetter,
  type HandLandmarks,
  type Landmark,
  type LetterScore,
  type SignLetter,
} from '../packages/shared/src/index.ts';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

type Sample = {
  file: string;
  split: string;
  letter: SignLetter;
  source: string;
  handedness: string;
  score: number;
  hand: HandLandmarks;
};

type Evaluated = {
  sample: Sample;
  ranked: LetterScore[];
  trueScore: number; // scoreLetter(hand, label).score
  confirmed: boolean; // trueScore >= MATCH_THRESHOLD
  falseConfirm: boolean; // some OTHER letter scored >= MATCH_THRESHOLD
  hints: string[]; // hints from scoreLetter(hand, label)
  feats: RawFeatures;
};

type Stats = {
  n: number;
  correct: number; // top-1 correct
  confirmed: number;
  falseConfirm: number;
};

type RawFeatures = {
  index: number;
  middle: number;
  ring: number;
  pinky: number;
  thumbToIndexTip: number;
  thumbToMiddleTip: number;
  acrossMargin: number;
  togetherGap: number;
};

const FEATURE_NAMES: (keyof RawFeatures)[] = [
  'index',
  'middle',
  'ring',
  'pinky',
  'thumbToIndexTip',
  'thumbToMiddleTip',
  'acrossMargin',
  'togetherGap',
];

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

/** Linear-interpolated percentile. `sorted` must be ascending; `p` in [0, 1]. */
function percentile(sorted: readonly number[], p: number): number | null {
  if (sorted.length === 0) return null;
  if (sorted.length === 1) return sorted[0]!;
  const pos = p * (sorted.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo]!;
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (pos - lo);
}

function sortedCopy(values: readonly number[]): number[] {
  return [...values].sort((a, b) => a - b);
}

function dist(a: Landmark, b: Landmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** Same raw-geometry formulas as classify.ts, recomputed here for reporting. */
function rawFeatures(hand: HandLandmarks): RawFeatures {
  const wrist = hand[LM.WRIST]!;
  const palm = Math.max(dist(wrist, hand[LM.MIDDLE_MCP]!), 1e-9);

  const ratioOf = (tipIndex: number, pipIndex: number): number =>
    dist(wrist, hand[tipIndex]!) / Math.max(dist(wrist, hand[pipIndex]!), 1e-9);

  const thumbTip = hand[LM.THUMB_TIP]!;
  const dIndexMcp = dist(thumbTip, hand[LM.INDEX_MCP]!);
  const dRingMcp = dist(thumbTip, hand[LM.RING_MCP]!);
  const dPinkyMcp = dist(thumbTip, hand[LM.PINKY_MCP]!);
  const acrossMargin = (dIndexMcp - Math.min(dRingMcp, dPinkyMcp)) / palm;

  const togetherGap =
    (dist(hand[LM.INDEX_TIP]!, hand[LM.MIDDLE_TIP]!) +
      dist(hand[LM.MIDDLE_TIP]!, hand[LM.RING_TIP]!) +
      dist(hand[LM.RING_TIP]!, hand[LM.PINKY_TIP]!)) /
    3 /
    palm;

  return {
    index: ratioOf(LM.INDEX_TIP, LM.INDEX_PIP),
    middle: ratioOf(LM.MIDDLE_TIP, LM.MIDDLE_PIP),
    ring: ratioOf(LM.RING_TIP, LM.RING_PIP),
    pinky: ratioOf(LM.PINKY_TIP, LM.PINKY_PIP),
    thumbToIndexTip: dist(thumbTip, hand[LM.INDEX_TIP]!) / palm,
    thumbToMiddleTip: dist(thumbTip, hand[LM.MIDDLE_TIP]!) / palm,
    acrossMargin,
    togetherGap,
  };
}

function fmtPct(x: number | null): string {
  if (x === null) return '     -';
  return `${(100 * x).toFixed(1)}%`.padStart(6);
}

function fmtNum(x: number | null, digits = 3): string {
  if (x === null) return '    -';
  return x.toFixed(digits).padStart(digits + 3);
}

function round4(x: number | null): number | null {
  return x === null ? null : Math.round(x * 10000) / 10000;
}

function emptyStats(): Stats {
  return { n: 0, correct: 0, confirmed: 0, falseConfirm: 0 };
}

function addStats(stats: Stats, ev: Evaluated): void {
  stats.n += 1;
  if (ev.ranked[0] && ev.ranked[0].letter === ev.sample.letter) stats.correct += 1;
  if (ev.confirmed) stats.confirmed += 1;
  if (ev.falseConfirm) stats.falseConfirm += 1;
}

function statsRates(stats: Stats): { top1: number | null; confirm: number | null; falseConfirm: number | null } {
  if (stats.n === 0) return { top1: null, confirm: null, falseConfirm: null };
  return {
    top1: stats.correct / stats.n,
    confirm: stats.confirmed / stats.n,
    falseConfirm: stats.falseConfirm / stats.n,
  };
}

// -----------------------------------------------------------------------------
// Argument parsing / loading
// -----------------------------------------------------------------------------

const args = process.argv.slice(2);
const filePaths: string[] = [];
let jsonOut: string | null = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--json') {
    jsonOut = args[i + 1] ?? null;
    i += 1;
  } else {
    filePaths.push(args[i]!);
  }
}

if (filePaths.length === 0) {
  console.error('Usage: bun scripts/eval-classifier.ts <file.jsonl> [more.jsonl ...] [--json out.json]');
  process.exit(1);
}

function isSignLetter(value: unknown): value is SignLetter {
  return typeof value === 'string' && (STILL_LETTERS as readonly string[]).includes(value);
}

function loadFile(path: string): Sample[] {
  const text = readFileSync(path, 'utf8');
  const samples: Sample[] = [];
  let skipped = 0;
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    let obj: any;
    try {
      obj = JSON.parse(line);
    } catch {
      skipped += 1;
      continue;
    }
    if (!isSignLetter(obj?.letter)) {
      skipped += 1;
      continue;
    }
    const lms = obj?.landmarks;
    if (!Array.isArray(lms) || lms.length !== 21) {
      skipped += 1;
      continue;
    }
    const hand: Landmark[] = lms.map((p: any) => ({
      x: Number(p?.[0]),
      y: Number(p?.[1]),
      z: Number(p?.[2]),
    }));
    if (
      hand.some(
        (p) => !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z),
      )
    ) {
      skipped += 1;
      continue;
    }
    samples.push({
      file: path.split('/').pop() ?? path, // group by input JSONL (train/test/eval)
      split: typeof obj.split === 'string' ? obj.split : '',
      letter: obj.letter as SignLetter,
      source: typeof obj.source === 'string' ? obj.source : '',
      handedness: typeof obj.handedness === 'string' ? obj.handedness : '',
      score: Number(obj.score),
      hand,
    });
  }
  if (skipped > 0) {
    console.error(`[${path}] skipped ${skipped} unusable line(s)`);
  }
  return samples;
}

// -----------------------------------------------------------------------------
// Evaluation
// -----------------------------------------------------------------------------

const evaluated: Evaluated[] = [];
for (const path of filePaths) {
  for (const sample of loadFile(path)) {
    const hand = sample.hand;
    const ranked = rankLetters(hand);
    const trueResult = scoreLetter(hand, sample.letter);
    evaluated.push({
      sample,
      ranked,
      trueScore: trueResult.score,
      confirmed: trueResult.score >= MATCH_THRESHOLD,
      falseConfirm: ranked.some(
        (r) => r.letter !== sample.letter && r.score >= MATCH_THRESHOLD,
      ),
      hints: trueResult.hints,
      feats: rawFeatures(hand),
    });
  }
}

if (evaluated.length === 0) {
  console.error('No usable samples found.');
  process.exit(1);
}

// --- Section 1: per file + overall -------------------------------------------
const perFile = new Map<string, Stats>();
for (const ev of evaluated) {
  const key = ev.sample.file || '(unknown file)';
  let stats = perFile.get(key);
  if (!stats) {
    stats = emptyStats();
    perFile.set(key, stats);
  }
  addStats(stats, ev);
}
const overall = emptyStats();
for (const ev of evaluated) addStats(overall, ev);

const lines: string[] = [];

lines.push('== Per input file ==');
lines.push(
  'file'.padEnd(36) +
    'N'.padStart(6) +
    'top-1'.padStart(9) +
    'confirm'.padStart(10) +
    'false-cf'.padStart(10),
);
for (const [file, stats] of perFile) {
  const r = statsRates(stats);
  lines.push(
    file.slice(0, 35).padEnd(36) +
      String(stats.n).padStart(6) +
      fmtPct(r.top1).padStart(9) +
      fmtPct(r.confirm).padStart(10) +
      fmtPct(r.falseConfirm).padStart(10),
  );
}
{
  const r = statsRates(overall);
  lines.push(
    'OVERALL'.padEnd(36) +
      String(overall.n).padStart(6) +
      fmtPct(r.top1).padStart(9) +
      fmtPct(r.confirm).padStart(10) +
      fmtPct(r.falseConfirm).padStart(10),
  );
}

// --- Section 2: confusion matrix ---------------------------------------------
const letters = [...STILL_LETTERS];
const confusion = new Map<string, Map<string, number>>();
for (const trueL of letters) {
  confusion.set(
    trueL,
    new Map(letters.map((predL) => [predL, 0] as const)),
  );
}
for (const ev of evaluated) {
  const pred = ev.ranked[0]?.letter ?? ev.sample.letter;
  const row = confusion.get(ev.sample.letter)!;
  row.set(pred, (row.get(pred) ?? 0) + 1);
}
lines.push('');
lines.push('== Confusion matrix (rows = true letter, cols = top-1 prediction) ==');
lines.push('true\\pred' + letters.map((l) => l.padStart(7)).join('') + '   total');
for (const trueL of letters) {
  const row = confusion.get(trueL)!;
  const total = letters.reduce((acc, l) => acc + (row.get(l) ?? 0), 0);
  lines.push(
    trueL.padEnd(9) +
      letters.map((l) => String(row.get(l) ?? 0).padStart(7)).join('') +
      String(total).padStart(7),
  );
}

// --- Section 3: per-letter true-score percentiles + hints --------------------
lines.push('');
lines.push(
  '== Per-letter true-score percentiles + most common hints when not confirmed ==',
);
lines.push(
  'letter'.padEnd(7) +
    'N'.padStart(5) +
    'p10'.padStart(8) +
    'p25'.padStart(8) +
    'p50'.padStart(8) +
    'p75'.padStart(8) +
    '  top hints among NOT-confirmed samples',
);
const perLetterJson: Record<string, unknown> = {};
for (const letter of letters) {
  const evs = evaluated.filter((ev) => ev.sample.letter === letter);
  const scores = sortedCopy(evs.map((ev) => ev.trueScore));
  const p10 = percentile(scores, 0.1);
  const p25 = percentile(scores, 0.25);
  const p50 = percentile(scores, 0.5);
  const p75 = percentile(scores, 0.75);

  const hintCounts = new Map<string, number>();
  for (const ev of evs) {
    if (ev.confirmed) continue;
    for (const hint of ev.hints) {
      hintCounts.set(hint, (hintCounts.get(hint) ?? 0) + 1);
    }
  }
  const topHints = [...hintCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([hint, count]) => `${hint} (${count})`);

  lines.push(
    letter.padEnd(7) +
      String(evs.length).padStart(5) +
      fmtNum(p10).padStart(8) +
      fmtNum(p25).padStart(8) +
      fmtNum(p50).padStart(8) +
      fmtNum(p75).padStart(8) +
      '  ' + (topHints.length > 0 ? topHints.join('; ') : '(all confirmed)'),
  );

  perLetterJson[letter] = {
    n: evs.length,
    scorePercentiles: {
      p10: round4(p10),
      p25: round4(p25),
      p50: round4(p50),
      p75: round4(p75),
    },
    topHintsAmongNotConfirmed: [...hintCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 3)
      .map(([hint, count]) => ({ hint, count })),
  };
}

// --- Section 4: per-letter raw-feature percentiles ---------------------------
lines.push('');
lines.push('== Per-letter raw feature percentiles (p5/p25/p50/p75/p95) ==');
const featuresJson: Record<string, unknown> = {};
for (const letter of letters) {
  const evs = evaluated.filter((ev) => ev.sample.letter === letter);
  lines.push(`-- letter ${letter} (N=${evs.length}) --`);
  lines.push(
    'feature'.padEnd(18) +
      'p5'.padStart(8) +
      'p25'.padStart(8) +
      'p50'.padStart(8) +
      'p75'.padStart(8) +
      'p95'.padStart(8),
  );
  const featureStats: Record<string, unknown> = {};
  for (const name of FEATURE_NAMES) {
    const sorted = sortedCopy(evs.map((ev) => ev.feats[name]));
    const p5 = percentile(sorted, 0.05);
    const p25 = percentile(sorted, 0.25);
    const p50 = percentile(sorted, 0.5);
    const p75 = percentile(sorted, 0.75);
    const p95 = percentile(sorted, 0.95);
    lines.push(
      name.padEnd(18) +
        fmtNum(p5).padStart(8) +
        fmtNum(p25).padStart(8) +
        fmtNum(p50).padStart(8) +
        fmtNum(p75).padStart(8) +
        fmtNum(p95).padStart(8),
    );
    featureStats[name] = {
      p5: round4(p5),
      p25: round4(p25),
      p50: round4(p50),
      p75: round4(p75),
      p95: round4(p95),
    };
  }
  featuresJson[letter] = featureStats;
}

// --- Section 5: per-source accuracy, lowest 8 first --------------------------
const perSource = new Map<string, Stats>();
for (const ev of evaluated) {
  const key = ev.sample.source || '(unknown source)';
  let stats = perSource.get(key);
  if (!stats) {
    stats = emptyStats();
    perSource.set(key, stats);
  }
  addStats(stats, ev);
}
const sourcesSorted = [...perSource.entries()].sort((a, b) => {
  const ra = a[1].n === 0 ? 2 : a[1].correct / a[1].n;
  const rb = b[1].n === 0 ? 2 : b[1].correct / b[1].n;
  if (ra !== rb) return ra - rb;
  return a[0].localeCompare(b[0]);
});
lines.push('');
lines.push('== Per-source clip accuracy (lowest 8 first) ==');
lines.push('source'.padEnd(40) + 'N'.padStart(6) + 'top-1'.padStart(9) + 'confirm'.padStart(10));
for (const [source, stats] of sourcesSorted.slice(0, 8)) {
  const r = statsRates(stats);
  lines.push(
    source.slice(0, 39).padEnd(40) +
      String(stats.n).padStart(6) +
      fmtPct(r.top1).padStart(9) +
      fmtPct(r.confirm).padStart(10),
  );
}

// -----------------------------------------------------------------------------
// Output
// -----------------------------------------------------------------------------

const reportText = lines.join('\n');
console.log(reportText);

if (jsonOut) {
  const report = {
    files: [...perFile.entries()].map(([file, stats]) => ({
      file,
      n: stats.n,
      ...statsRates(stats),
    })),
    overall: { n: overall.n, ...statsRates(overall) },
    confusion: {
      rows: letters,
      cols: letters,
      counts: Object.fromEntries(
        letters.map((trueL) => [
          trueL,
          Object.fromEntries(letters.map((predL) => [predL, confusion.get(trueL)!.get(predL) ?? 0])),
        ]),
      ),
    },
    perLetter: perLetterJson,
    features: featuresJson,
    sources: sourcesSorted.map(([source, stats]) => ({
      source,
      n: stats.n,
      ...statsRates(stats),
    })),
  };
  writeFileSync(jsonOut, JSON.stringify(report, null, 2) + '\n');
  console.error(`\nJSON report written to ${jsonOut}`);
}
