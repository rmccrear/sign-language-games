#!/usr/bin/env bun
/**
 * Pull signer-capture takes from D1 (local wrangler state by default, --remote for deployed)
 * into a local JSONL file, one take per line: { id, createdAt, ...SampleTake }.
 *
 * Optionally also writes the eval-classifier JSONL (--eval-out) for the exported takes.
 *
 * Usage: bun scripts/export-samples.ts [--remote] [--out <path>] [--eval-out <path>]
 *        [--every <n>] [--include-mistakes] [--help]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import * as path from 'node:path';
import { validateSampleTake } from '../packages/shared/src/index.ts';
import type { SampleTake } from '../packages/shared/src/index.ts';
import { takesToEvalLines } from '../packages/shared/src/sample-eval.ts';

const USAGE = `Usage: bun scripts/export-samples.ts [--remote] [--out <path>] [--eval-out <path>] [--every <n>] [--include-mistakes] [--help]

  --remote            read the deployed D1 database (default: local wrangler dev state)
  --out <p>           output JSONL path (default: samples/export-<YYYY-MM-DD>.jsonl under the repo root)
  --eval-out <p>      also write eval-classifier JSONL for the exported takes to <p>
  --every <n>         keep every Nth frame in --eval-out (default 5, always keeps frame 0)
  --include-mistakes  include label "mistake" takes in --eval-out (default: excluded)
  --help              show this message and exit
`;

const REPO_ROOT = path.resolve(import.meta.dir, '..');
const API_DIR = path.join(REPO_ROOT, 'apps', 'api');
const DB = 'sign-language-games-samples';
const PAGE = 200;

type Row = { id: string; created_at: string; take_json: string };

function today(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** wrangler --json prints a JSON array; tolerate leading/trailing log lines. */
function parseJsonArray(text: string): unknown[] {
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start < 0 || end < start) throw new Error(`unexpected wrangler output: ${text.slice(0, 400)}`);
  const parsed: unknown = JSON.parse(text.slice(start, end + 1));
  if (!Array.isArray(parsed)) throw new Error('wrangler --json did not return an array');
  return parsed as unknown[];
}

function rowsFrom(text: string): Row[] {
  const rows: Row[] = [];
  for (const entry of parseJsonArray(text)) {
    if (!entry || typeof entry !== 'object' || !('results' in entry)) continue;
    const res = (entry as { results?: unknown }).results;
    if (!Array.isArray(res)) continue;
    for (const r of res as unknown[]) {
      if (!r || typeof r !== 'object') continue;
      const row = r as Partial<Row>;
      if (typeof row.id === 'string' && typeof row.created_at === 'string' && typeof row.take_json === 'string') {
        rows.push({ id: row.id, created_at: row.created_at, take_json: row.take_json });
      }
    }
  }
  return rows;
}

function main(argv: string[]): number {
  let remote = false;
  let out = '';
  let evalOut = '';
  let every = 5;
  let includeMistakes = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] ?? '';
    if (a === '--help' || a === '-h') {
      process.stdout.write(USAGE);
      return 0;
    }
    if (a === '--remote') {
      remote = true;
      continue;
    }
    if (a === '--include-mistakes') {
      includeMistakes = true;
      continue;
    }
    if (a === '--out') {
      const v = argv[i + 1];
      if (!v) {
        process.stderr.write('--out requires a path\n' + USAGE);
        return 2;
      }
      out = v;
      i++;
      continue;
    }
    if (a === '--eval-out') {
      const v = argv[i + 1];
      if (!v) {
        process.stderr.write('--eval-out requires a path\n' + USAGE);
        return 2;
      }
      evalOut = v;
      i++;
      continue;
    }
    if (a === '--every') {
      const v = argv[i + 1];
      const n = v === undefined ? Number.NaN : Number(v);
      if (!Number.isFinite(n)) {
        process.stderr.write('--every requires a number\n' + USAGE);
        return 2;
      }
      every = n;
      i++;
      continue;
    }
    process.stderr.write(`unknown option: ${a}\n${USAGE}`);
    return 2;
  }

  const outPath = out ? path.resolve(out) : path.join(REPO_ROOT, 'samples', `export-${today()}.jsonl`);
  const mode = remote ? '--remote' : '--local';
  const lines: string[] = [];
  const counts: Record<string, number> = {};
  const evalTakes: (SampleTake & { id?: string })[] = [];
  let invalidTakes = 0;

  try {
    mkdirSync(path.dirname(outPath), { recursive: true });
    let offset = 0;
    for (;;) {
      const sql = `SELECT id, created_at, take_json FROM samples ORDER BY created_at, id LIMIT ${PAGE} OFFSET ${offset}`;
      const proc = Bun.spawnSync(
        ['bunx', 'wrangler', 'd1', 'execute', DB, mode, '--json', '--command', sql],
        { cwd: API_DIR, stdout: 'pipe', stderr: 'pipe' },
      );
      if (proc.exitCode !== 0) {
        const err = proc.stderr.toString();
        process.stderr.write(err || `wrangler exited with code ${proc.exitCode}\n`);
        return 1;
      }
      const rows = rowsFrom(proc.stdout.toString());
      if (rows.length === 0) break;
      for (const row of rows) {
        let take: Record<string, unknown> = {};
        try {
          const parsed: unknown = JSON.parse(row.take_json);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) take = parsed as Record<string, unknown>;
        } catch {
          take = {};
        }
        const record: Record<string, unknown> = { id: row.id, createdAt: row.created_at, ...take };
        lines.push(JSON.stringify(record));
        const letter = typeof take.letter === 'string' ? take.letter : '?';
        counts[letter] = (counts[letter] ?? 0) + 1;

        const validated = validateSampleTake(record);
        if (validated.ok) evalTakes.push({ ...validated.take, id: row.id });
        else invalidTakes += 1;
      }
      if (rows.length < PAGE) break;
      offset += PAGE;
    }
    writeFileSync(outPath, lines.length > 0 ? lines.join('\n') + '\n' : '');
  } catch (e) {
    process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
    return 1;
  }

  process.stderr.write(`exported ${lines.length} takes -> ${outPath}\n`);
  const letterLine = Object.keys(counts)
    .sort()
    .map((k) => `${k}:${counts[k] ?? 0}`)
    .join(' ');
  process.stderr.write(`${letterLine || '(no takes)'}\n`);

  if (evalOut) {
    try {
      const evalPath = path.resolve(evalOut);
      const evalLines = takesToEvalLines(evalTakes, { every, includeMistakes });
      mkdirSync(path.dirname(evalPath), { recursive: true });
      writeFileSync(
        evalPath,
        evalLines.length > 0 ? evalLines.map((l) => JSON.stringify(l)).join('\n') + '\n' : '',
      );
      process.stderr.write(`wrote ${evalLines.length} eval lines -> ${evalPath}\n`);
      if (invalidTakes > 0) {
        process.stderr.write(`skipped ${invalidTakes} invalid take(s) for eval lines\n`);
      }
    } catch (e) {
      process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
      return 1;
    }
  }

  return 0;
}

if (import.meta.main) process.exit(main(process.argv.slice(2)));
