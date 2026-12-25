#!/usr/bin/env bun
/**
 * fw-task: delegate a scoped grunt-coding task to Fireworks, with an automatic
 * check-and-fix loop.
 *
 * Claude (the orchestrator) writes the contract: what to do, which files are
 * context (read-only), which files Fireworks may write, and the command that
 * proves it worked. Fireworks does the typing. This script:
 *   1. builds the prompt with the REAL contents of context + editable files
 *   2. calls Fireworks (scripts/fw.ts) for JSON {files:[{path,content}]}
 *   3. writes only files in the --edit allowlist
 *   4. runs --check; on failure sends the errors back, up to --rounds times
 *   5. appends a record to .fw/log.jsonl (for evaluating Fireworks)
 *
 * Usage:
 *   bun scripts/fw-task.ts \
 *     --task "Add a /health/version route returning {version}" \
 *     --context packages/shared/src/story.ts \
 *     --edit apps/api/src/index.ts \
 *     --check "cd apps/api && bunx tsc --noEmit -p ." \
 *     [--rounds 3] [--task-file spec.md] [--max-tokens 30000]
 */
import { mkdirSync, appendFileSync, existsSync, writeFileSync } from "node:fs";
import { dirname, resolve, relative } from "node:path";

const root = resolve(import.meta.dir, "..");
const argv = process.argv.slice(2);
const ctx: string[] = [], edit: string[] = [];
let task = "", check = "", rounds = 3, maxTokens = 30000;
for (let i = 0; i < argv.length; i++) {
  const v = argv[i];
  /** The value after the current flag; a flag given last, with no value, is an error. */
  const value = (): string => {
    const next = argv[++i];
    if (next === undefined) {
      console.error(`fw-task: ${v} needs a value`);
      process.exit(2);
    }
    return next;
  };
  const take = (list: string[]) => {
    for (let next = argv[i + 1]; next !== undefined && !next.startsWith("--"); next = argv[i + 1]) {
      list.push(next);
      i++;
    }
  };
  if (v === "--task") task += value() + "\n";
  else if (v === "--task-file") task += (await Bun.file(value()).text()) + "\n";
  else if (v === "--context") take(ctx);
  else if (v === "--edit") take(edit);
  else if (v === "--check") check = value();
  else if (v === "--rounds") rounds = Number(value());
  else if (v === "--max-tokens") maxTokens = Number(value());
}
if (!task || edit.length === 0) {
  console.error("fw-task: need --task (or --task-file) and at least one --edit file");
  process.exit(2);
}

const read = async (p: string) => (existsSync(resolve(root, p)) ? await Bun.file(resolve(root, p)).text() : null);
const block = async (p: string) => {
  const c = await read(p);
  return c === null ? `=== ${p}\n(new file — create it)\n` : `=== ${p}\n${c}\n`;
};

async function buildPrompt(feedback?: string) {
  const parts = [
    `You are doing a scoped coding task in a Bun + TypeScript monorepo.`,
    `Return ONLY JSON: {"files":[{"path":"...","content":"COMPLETE file content"}],"notes":"one or two sentences"}.`,
    `You may ONLY write these paths: ${edit.join(", ")}. Context files are read-only facts: use their real names, types and signatures exactly; never invent imports or APIs that are not shown.`,
    `\n# TASK\n${task}`,
  ];
  if (ctx.length) parts.push(`\n# CONTEXT (read-only)\n${(await Promise.all(ctx.map(block))).join("\n")}`);
  parts.push(`\n# FILES YOU MAY EDIT (current contents)\n${(await Promise.all(edit.map(block))).join("\n")}`);
  if (feedback) parts.push(`\n# YOUR PREVIOUS ATTEMPT FAILED THE CHECK\nCommand: ${check}\n${feedback}\nFix the errors. Return complete files.`);
  return parts.join("\n");
}

function runCheck(): { ok: boolean; out: string } {
  if (!check) return { ok: true, out: "" };
  // pipefail: `bun test | tail` must not hide a failing test run
  const p = Bun.spawnSync(["bash", "-c", `set -o pipefail; ${check}`], { cwd: root });
  const out = (p.stdout.toString() + p.stderr.toString()).trim();
  return { ok: p.exitCode === 0, out: out.slice(-6000) };
}

const dir = resolve(root, ".fw");
mkdirSync(dir, { recursive: true });
// pid + random suffix: parallel fw-task runs must never share prompt files
const stamp = `${new Date().toISOString().replace(/[:.]/g, "-")}-${process.pid}-${Math.random().toString(36).slice(2, 6)}`;
const log: any = { at: new Date().toISOString(), task: task.trim().slice(0, 300), edit, ctx, check, rounds: [] };

let feedback: string | undefined;
let passed = false;
for (let r = 1; r <= rounds; r++) {
  const promptPath = resolve(dir, `${stamp}-r${r}.prompt.md`);
  writeFileSync(promptPath, await buildPrompt(feedback));
  const t0 = performance.now();
  const call = Bun.spawnSync(
    ["bun", resolve(root, "scripts/fw.ts"), "--json", "--max-tokens", String(maxTokens), "--file", promptPath],
    { cwd: root },
  );
  const stderr = call.stderr.toString();
  const stat = stderr.match(/\[fw\] model=(\S+) in=(\S+) out=(\S+)/);
  const round: any = { round: r, model: stat?.[1], in: Number(stat?.[2]), out: Number(stat?.[3]), secs: +((performance.now() - t0) / 1000).toFixed(1) };
  console.error(`[fw-task] round ${r}: ${stderr.trim().split("\n").pop()}`);

  let data: any;
  try {
    data = JSON.parse(call.stdout.toString().trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    const truncated = /hit max_tokens/.test(stderr);
    round.result = truncated ? "truncated" : "bad-json";
    log.rounds.push(round);
    console.error(`[fw-task] ${round.result}: no usable JSON`);
    feedback = truncated
      ? `Your previous reply ran out of tokens before finishing (you spent them thinking). Think briefly, then output the JSON directly. Keep code compact.`
      : `Your reply was not valid JSON. Return only the JSON object.`;
    continue;
  }
  const written: string[] = [], rejected: string[] = [], empty: string[] = [];
  for (const f of data.files ?? []) {
    const rel = relative(root, resolve(root, f.path));
    if (!edit.includes(rel)) { rejected.push(rel); continue; }
    // Guard: an empty file "passes" type checks trivially — never accept one.
    if (typeof f.content !== "string" || f.content.trim().length < 20) { empty.push(rel); continue; }
    mkdirSync(dirname(resolve(root, rel)), { recursive: true });
    writeFileSync(resolve(root, rel), f.content);
    written.push(rel);
  }
  round.written = written;
  if (rejected.length) round.rejected = rejected;
  if (data.notes) console.error(`[fw-task] notes: ${data.notes}`);
  console.error(`[fw-task] wrote: ${written.join(", ") || "(nothing)"}${rejected.length ? ` | REJECTED (out of scope): ${rejected.join(", ")}` : ""}`);

  // Guard: every editable file must exist with real content after the round.
  const missing = [];
  for (const p of edit) {
    const c = await read(p);
    if (c === null || c.trim().length < 20) missing.push(p);
  }
  if (empty.length || missing.length) {
    round.result = "empty";
    round.empty = [...new Set([...empty, ...missing])];
    log.rounds.push(round);
    console.error(`[fw-task] empty/missing files: ${round.empty.join(", ")}`);
    feedback = `These files were empty or missing in your reply: ${round.empty.join(", ")}. Return their COMPLETE content.`;
    continue;
  }

  const c = runCheck();
  round.result = c.ok ? "pass" : "fail";
  log.rounds.push(round);
  if (c.ok) { passed = true; break; }
  console.error(`[fw-task] check failed:\n${c.out.split("\n").slice(0, 25).join("\n")}`);
  feedback = c.out;
}

log.passed = passed;
appendFileSync(resolve(dir, "log.jsonl"), JSON.stringify(log) + "\n");
console.error(`[fw-task] ${passed ? "PASS" : "FAIL"} after ${log.rounds.length} round(s)`);
process.exit(passed ? 0 : 1);
