#!/usr/bin/env bun
/**
 * Per-letter percentiles (p5/p25/p50/p75/p95) of every raw measurement the
 * classifier uses, from landmark JSONL (scripts/extract-landmarks.py output).
 * usage: bun scripts/feature-percentiles.ts file.jsonl [...] [--letters TGS]
 */
import { measureHand, type HandLandmarks } from '../packages/shared/src/index.ts';

const args = process.argv.slice(2);
const li = args.indexOf('--letters');
const only = li >= 0 ? new Set(args[li + 1]!.toUpperCase().split('')) : null;
const files = args.filter((a, i) => !a.startsWith('--') && (li < 0 || i !== li + 1));

const byLetter = new Map<string, Map<string, number[]>>();
for (const f of files) {
  for (const line of (await Bun.file(f).text()).split('\n')) {
    if (!line.trim()) continue;
    const j = JSON.parse(line) as { letter: string; landmarks: number[][] };
    if (only && !only.has(j.letter)) continue;
    const hand = j.landmarks.map(([x, y, z]) => ({ x: x!, y: y!, z: z! })) as HandLandmarks;
    const m = measureHand(hand) as unknown as Record<string, unknown>;
    const flat: Record<string, number> = {};
    for (const [k, v] of Object.entries(m)) {
      if (typeof v === 'number') flat[k] = v;
      else if (k === 'ratios' && v) for (const [f2, r] of Object.entries(v)) flat[`ratio.${f2}`] = r as number;
      else if (k === 'features' && v)
        for (const [f2, r] of Object.entries(v)) if (typeof r === 'number') flat[f2] = r;
    }
    const t = byLetter.get(j.letter) ?? new Map<string, number[]>();
    for (const [k, v] of Object.entries(flat)) (t.get(k) ?? t.set(k, []).get(k)!).push(v);
    byLetter.set(j.letter, t);
  }
}
const pct = (s: number[], p: number) => {
  const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo]! + (s[hi]! - s[lo]!) * (i - lo);
};
for (const [letter, feats] of [...byLetter].sort()) {
  const n = feats.values().next().value?.length ?? 0;
  console.log(`-- ${letter} (N=${n})`);
  for (const [k, vals] of [...feats].sort()) {
    const s = [...vals].sort((a, b) => a - b);
    console.log(`  ${k.padEnd(20)} ${[0.05, 0.25, 0.5, 0.75, 0.95].map((p) => pct(s, p).toFixed(3).padStart(7)).join(' ')}`);
  }
}
