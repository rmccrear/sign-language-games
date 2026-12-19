#!/usr/bin/env bun
/**
 * spend: local Fireworks/Nexus usage report from our own logs.
 *
 *   bun scripts/spend.ts            # totals + by model + by day
 *
 * Sources (gitignored, local only):
 *   .fw/usage.jsonl  every scripts/fw.ts call (from Dec 15 afternoon on)
 *   .fw/log.jsonl    fw-task rounds (covers calls made before usage.jsonl existed)
 *
 * NOT included: Fireworks calls made by the running Worker (in-game story
 * generation) and anything outside this repo. The Nexus dashboard is the
 * source of truth: https://nexus.fireworks.ai/routing
 *
 * Cost: Nexus Pro is a flat plan with included usage, so we spend no money
 * per token. The "list-price estimate" uses ASSUMED per-million-token rates
 * (env FW_IN_PER_M / FW_OUT_PER_M) only to show what it would roughly cost
 * pay-as-you-go; treat it as an estimate, not a bill.
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const IN_PER_M = Number(process.env.FW_IN_PER_M ?? 0.6); // assumed $/M input tokens
const OUT_PER_M = Number(process.env.FW_OUT_PER_M ?? 2.2); // assumed $/M output tokens

type Rec = { at: string; model: string; in: number; out: number; secs: number; src: string };
const recs: Rec[] = [];

async function lines(p: string) {
  const f = resolve(root, p);
  return existsSync(f) ? (await Bun.file(f).text()).trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
}

const usage = await lines(".fw/usage.jsonl");
for (const u of usage) recs.push({ at: u.at, model: u.model, in: u.in, out: u.out, secs: u.secs, src: "fw" });
// Add only the fw-task rounds that usage.jsonl doesn't have. Match on token
// counts, not time: a task is stamped when it starts and a call when it ends,
// so the first task in each worktree looks older than its own calls.
const logged = new Set(usage.map((u) => `${u.in}:${u.out}`));
for (const t of await lines(".fw/log.jsonl")) {
  for (const r of t.rounds) if (!logged.has(`${r.in}:${r.out}`)) recs.push({ at: t.at, model: r.model ?? "?", in: r.in || 0, out: r.out || 0, secs: r.secs || 0, src: "task" });
}

const sum = (rs: Rec[]) => rs.reduce((a, r) => ({ n: a.n + 1, in: a.in + r.in, out: a.out + r.out, secs: a.secs + r.secs }), { n: 0, in: 0, out: 0, secs: 0 });
const est = (s: { in: number; out: number }) => (s.in / 1e6) * IN_PER_M + (s.out / 1e6) * OUT_PER_M;
const fmt = (n: number) => n.toLocaleString("en-US");
const row = (label: string, s: ReturnType<typeof sum>) =>
  `${label.padEnd(34)} ${String(s.n).padStart(5)} calls  in ${fmt(s.in).padStart(9)}  out ${fmt(s.out).padStart(9)}  ${(s.secs / 60).toFixed(1).padStart(6)} min  ~$${est(s).toFixed(2)}`;

const total = sum(recs);
console.log("Fireworks via Nexus — local logs (excludes in-game Worker calls)\n");
console.log(row("TOTAL", total));
console.log("\nBy model:");
for (const m of [...new Set(recs.map((r) => r.model.replace(/-\d{4}-/, "-")))].sort())
  console.log(row("  " + m, sum(recs.filter((r) => r.model.replace(/-\d{4}-/, "-") === m))));
console.log("\nBy day (UTC):");
for (const d of [...new Set(recs.map((r) => r.at.slice(0, 10)))].sort())
  console.log(row("  " + d, sum(recs.filter((r) => r.at.startsWith(d)))));
console.log(`\n~$ = list-price estimate at assumed $${IN_PER_M}/M in, $${OUT_PER_M}/M out. Actual cost on Nexus Pro: $0 (flat plan; pauses at the usage cap).`);
console.log("Authoritative usage: https://nexus.fireworks.ai/routing  (key expires 2026-12-22)");
