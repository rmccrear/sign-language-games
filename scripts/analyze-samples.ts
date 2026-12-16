#!/usr/bin/env bun
/**
 * Replay signer-capture takes through the CURRENT classifier and print accuracy tables.
 *
 * Usage: bun scripts/analyze-samples.ts <file...> [--camera-only] [--json]
 *        [--eval-out <path>] [--every <n>] [--include-mistakes] [--not-sign-out <path>]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { SIGN_LETTERS, evaluateTakes, validateSampleTake } from '../packages/shared/src/index.ts';
import type { EvalReport, SampleTake } from '../packages/shared/src/index.ts';
import { takesToEvalLines } from '../packages/shared/src/sample-eval.ts';

const USAGE = `Usage: bun scripts/analyze-samples.ts <file...> [--camera-only] [--json]
       [--eval-out <path>] [--every <n>] [--include-mistakes] [--not-sign-out <path>]

  <file...>          .jsonl (one take per line) or .json (array of takes, or { takes: [...] })
  --camera-only      drop takes whose source is "simulated"
  --json             print the EvalReport as JSON instead of tables
  --eval-out <path>  also write eval-classifier JSONL for the kept takes to <path>
  --every <n>        keep every Nth frame in --eval-out (default 5, always keeps frame 0)
  --include-mistakes include label "mistake" takes in --eval-out (default: excluded)
  --not-sign-out <p> write frames of "Not a sign" takes to <p> (negatives for scripts/negatives.ts --recorded)
`;

function table(header: string[], rows: string[][]): string {
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => (r[i] ?? '').length)));
  const fmtRow = (cells: string[]) =>
    cells.map((c, i) => (i === 0 ? c.padEnd(widths[i] ?? 0) : c.padStart(widths[i] ?? 0))).join('  ');
  return [fmtRow(header), ...rows.map(fmtRow)].join('\n');
}

/** Pure: render the EvalReport + the takes it came from as plain-text tables. */
export function formatReport(report: EvalReport, takes: readonly SampleTake[]): string {
  const out: string[] = [];
  const supported = new Set<string>(SIGN_LETTERS);

  // 1. Summary
  const byLabel: Record<string, number> = {};
  const bySource: Record<string, number> = {};
  const signers = new Set<string>();
  for (const t of takes) {
    byLabel[t.label] = (byLabel[t.label] ?? 0) + 1;
    bySource[t.source] = (bySource[t.source] ?? 0) + 1;
    if (t.signerId) signers.add(t.signerId);
  }
  const fmtCounts = (m: Record<string, number>) =>
    Object.keys(m)
      .sort()
      .map((k) => `${k}:${m[k] ?? 0}`)
      .join(' ') || '-';
  out.push('Summary');
  out.push(`  total takes: ${takes.length}`);
  out.push(`  by label: ${fmtCounts(byLabel)}`);
  out.push(`  by source: ${fmtCounts(bySource)}`);
  out.push(`  distinct signerIds: ${signers.size}`);
  out.push('');

  // Per-letter means over good takes from report.takes
  const stats: Record<string, { n: number; top: number; hit: number }> = {};
  for (const te of report.takes) {
    if (te.label !== 'good') continue;
    let s = stats[te.letter];
    if (!s) {
      s = { n: 0, top: 0, hit: 0 };
      stats[te.letter] = s;
    }
    s.n += 1;
    s.top += te.meanTopScore;
    s.hit += te.frameHitRate;
  }

  // 2. Per-letter accuracy
  const letters = Array.from(new Set([...Object.keys(report.perLetter), ...Object.keys(stats)])).sort();
  const accRows = letters.map((letter) => {
    const p = report.perLetter[letter];
    const s = stats[letter];
    const n = p?.takes ?? s?.n ?? 0;
    const correct = p?.correct ?? 0;
    const acc = n > 0 ? (correct / n) * 100 : 0;
    const top = s && s.n > 0 ? s.top / s.n : 0;
    const hit = s && s.n > 0 ? s.hit / s.n : 0;
    return [
      supported.has(letter) ? letter : `${letter} (not recognized yet)`,
      String(n),
      String(correct),
      acc.toFixed(1),
      top.toFixed(3),
      hit.toFixed(3),
    ];
  });
  out.push('Per-letter accuracy (good takes)');
  out.push(table(['letter', 'takes', 'correct', 'accuracy%', 'mean top score', 'mean frame hit rate'], accRows));
  out.push('');

  // 3. Confusion matrix (good takes)
  const cols = [...SIGN_LETTERS, 'none'];
  const confLetters = Object.keys(report.confusion).sort();
  const confRows = confLetters.map((letter) => {
    const row: Record<string, number> = report.confusion[letter] ?? {};
    return [letter, ...cols.map((c) => String(row[c] ?? 0))];
  });
  out.push('Confusion matrix (good takes; rows = signed, cols = predicted)');
  out.push(table(['signed', ...cols], confRows));
  out.push('');

  // 4. False accepts
  out.push(`False accepts: ${report.falseAccepts.length}`);
  for (const f of report.falseAccepts.slice(0, 20)) out.push(`  ${f.letter} (${f.label}) -> ${f.predicted}`);
  return out.join('\n');
}

function loadFile(file: string): unknown[] {
  const text = readFileSync(file, 'utf8');
  if (file.endsWith('.jsonl')) {
    const items: unknown[] = [];
    for (const line of text.split(/\r?\n/)) {
      const t = line.trim();
      if (!t) continue;
      items.push(JSON.parse(t));
    }
    return items;
  }
  const parsed: unknown = JSON.parse(text);
  if (Array.isArray(parsed)) return parsed as unknown[];
  if (parsed && typeof parsed === 'object' && 'takes' in parsed) {
    const inner = (parsed as { takes?: unknown }).takes;
    if (Array.isArray(inner)) return inner as unknown[];
  }
  throw new Error(`${file}: expected a JSON array of takes or { takes: [...] }`);
}

/** validateSampleTake drops unknown keys, so re-read `id` from the raw input row. */
function rawIdOf(item: unknown): string | undefined {
  if (!item || typeof item !== 'object') return undefined;
  const id = (item as Record<string, unknown>)['id'];
  return typeof id === 'string' ? id : undefined;
}

function main(argv: string[]): number {
  const files: string[] = [];
  let cameraOnly = false;
  let json = false;
  let evalOut: string | null = null;
  let every = 5;
  let includeMistakes = false;
  let notSignOut: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] ?? '';
    if (a === '--camera-only') cameraOnly = true;
    else if (a === '--json') json = true;
    else if (a === '--include-mistakes') includeMistakes = true;
    else if (a === '--not-sign-out') {
      const v = argv[i + 1];
      if (!v) {
        process.stderr.write('--not-sign-out requires a path\n' + USAGE);
        return 2;
      }
      notSignOut = v;
      i++;
    }
    else if (a === '--eval-out') {
      const v = argv[i + 1];
      if (!v) {
        process.stderr.write('--eval-out requires a path\n' + USAGE);
        return 2;
      }
      evalOut = v;
      i++;
    } else if (a === '--every') {
      const v = argv[i + 1];
      const n = v === undefined ? Number.NaN : Number(v);
      if (!Number.isFinite(n)) {
        process.stderr.write('--every requires a number\n' + USAGE);
        return 2;
      }
      every = n;
      i++;
    } else if (a === '--help' || a === '-h') {
      process.stdout.write(USAGE);
      return 0;
    } else if (a.startsWith('--')) {
      process.stderr.write(`unknown option: ${a}\n${USAGE}`);
      return 2;
    } else files.push(a);
  }
  if (files.length === 0) {
    process.stderr.write(USAGE);
    return 2;
  }

  const takes: (SampleTake & { id?: string })[] = [];
  let invalid = 0;
  const firstErrors: string[] = [];
  for (const file of files) {
    let items: unknown[];
    try {
      items = loadFile(file);
    } catch (e) {
      process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
      return 1;
    }
    for (const item of items) {
      const res = validateSampleTake(item);
      if (!res.ok) {
        invalid++;
        if (firstErrors.length < 3) firstErrors.push(`${file}: ${res.errors[0] ?? 'invalid take'}`);
        continue;
      }
      if (cameraOnly && res.take.source === 'simulated') continue;
      const id = rawIdOf(item);
      takes.push(id === undefined ? res.take : { ...res.take, id });
    }
  }

  if (invalid > 0) {
    process.stderr.write(`skipped ${invalid} invalid takes\n`);
    for (const err of firstErrors) process.stderr.write(`  ${err}\n`);
  }

  if (evalOut) {
    const evalLines = takesToEvalLines(takes, { every, includeMistakes });
    const body =
      evalLines.length > 0 ? evalLines.map((l) => JSON.stringify(l)).join('\n') + '\n' : '';
    try {
      writeFileSync(evalOut, body);
    } catch (e) {
      process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
      return 1;
    }
    process.stderr.write(`wrote ${evalLines.length} eval lines -> ${evalOut}\n`);
  }

  if (notSignOut) {
    const lines = takesToEvalLines(takes, { every, notSignOnly: true });
    writeFileSync(notSignOut, lines.map((l) => JSON.stringify(l)).join('\n') + (lines.length ? '\n' : ''));
    process.stderr.write(`wrote ${lines.length} not-sign frames -> ${notSignOut} (use: bun scripts/negatives.ts ... --recorded ${notSignOut})\n`);
  }

  const report = evaluateTakes(takes);
  process.stdout.write((json ? JSON.stringify(report, null, 2) : formatReport(report, takes)) + '\n');
  return 0;
}

if (import.meta.main) process.exit(main(process.argv.slice(2)));
