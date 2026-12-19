/**
 * False-positive check: hands that are NOT a finished sign should never confirm.
 *
 *   bun scripts/negatives.ts <letters.jsonl> [--others others.jsonl] [--recorded not-sign.jsonl]
 *
 * Builds three negative sets and reports, per letter, how often each set
 * passes that letter's MATCH_THRESHOLD:
 *   1. in-between: two real hands of different letters, aligned (wrist at the
 *      origin, palm size 1, wrist->middle knuckle pointing up, same handedness),
 *      then blended part-way (t = 0.35 / 0.5 / 0.65), i.e. a hand mid-transition
 *      or not yet formed. Passing as one of the two end letters is reported
 *      separately ("near"): the hold timer (HOLD_MS) is what culls those.
 *   2. relaxed: synthetic resting / half-closed hands (blends of open, fist, A,
 *      B and O fixtures with per-joint jitter, random rotation and mirroring).
 *   3. unrecognized: real hands of letters the game doesn't teach (optional).
 *   4. recorded: real "Not a sign" takes from the contribute screen (optional;
 *      bun scripts/analyze-samples.ts takes.jsonl --not-sign-out not-sign.jsonl).
 */
import { makeHand, scoreLetter, STILL_LETTERS, MATCH_THRESHOLD } from '../packages/shared/src/index.ts';

type P = { x: number; y: number; z: number };
type Sample = { letter: string; h: P[] };

const args = process.argv.slice(2);
const opt = (k: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const othersPath = opt('--others'), recordedPath = opt('--recorded');
const files = args.filter((a, i) => !a.startsWith('--') && !['--others', '--recorded'].includes(args[i - 1] ?? ''));
if (!files.length) throw new Error('usage: bun scripts/negatives.ts <letters.jsonl> [--others others.jsonl]');

const load = async (f: string): Promise<Sample[]> =>
  (await Bun.file(f).text()).trim().split('\n').map((l) => JSON.parse(l))
    .map((j) => ({ letter: j.letter, h: j.landmarks.map(([x, y, z]: number[]) => ({ x, y, z })) }));

let seed = 7;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

/** Wrist at origin, palm = 1, wrist->middle MCP along -y, index on the +x side. */
function align(h: P[]): P[] {
  const w = h[0]!, m = h[9]!;
  const dx = m.x - w.x, dy = m.y - w.y, len = Math.hypot(dx, dy, m.z - w.z) || 1;
  const ang = Math.atan2(dx, -dy), c = Math.cos(-ang), s = Math.sin(-ang);
  let out = h.map((p) => {
    const x = (p.x - w.x) / len, y = (p.y - w.y) / len;
    return { x: x * c - y * s, y: x * s + y * c, z: (p.z - w.z) / len };
  });
  if (out[5]!.x < out[17]!.x) out = out.map((p) => ({ ...p, x: -p.x }));
  return out;
}
const blend = (a: P[], b: P[], t: number) =>
  a.map((p, i) => ({ x: p.x + (b[i]!.x - p.x) * t, y: p.y + (b[i]!.y - p.y) * t, z: p.z + (b[i]!.z - p.z) * t }));

const real = (await Promise.all(files.map(load))).flat().filter((s) => (STILL_LETTERS as readonly string[]).includes(s.letter));
const byLetter = new Map<string, P[][]>();
for (const s of real) (byLetter.get(s.letter) ?? byLetter.set(s.letter, []).get(s.letter)!).push(align(s.h));
const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)]!;

const inBetween: { h: P[]; ends: string[] }[] = [];
for (let k = 0; k < 6000; k++) {
  const a = pick([...STILL_LETTERS]), b = pick(STILL_LETTERS.filter((l) => l !== a));
  if (!byLetter.has(a) || !byLetter.has(b)) continue;
  inBetween.push({ h: blend(pick(byLetter.get(a)!), pick(byLetter.get(b)!), pick([0.35, 0.5, 0.65])), ends: [a, b] });
}

const relaxed: P[][] = [];
const poses = ['open', 'fist', 'B', 'A', 'O'] as const;
for (let k = 0; k < 3000; k++) {
  const o = { rotateDeg: rnd() * 360, mirror: rnd() < 0.5, scale: 0.6 + rnd() * 0.8 };
  const pa = pick([...poses]), pb = pick(poses.filter((q) => q !== pa));
  // stay well between the two poses, never (nearly) one finished sign
  const h = blend(makeHand(pa as never, o), makeHand(pb as never, o), 0.3 + rnd() * 0.4);
  relaxed.push(h.map((p, i) => (i === 0 ? p : { x: p.x + (rnd() - 0.5) * 0.04, y: p.y + (rnd() - 0.5) * 0.04, z: p.z + (rnd() - 0.5) * 0.03 })));
}
const others = othersPath ? (await load(othersPath)).map((s) => s.h) : [];
const recorded = recordedPath ? (await load(recordedPath)).map((s) => s.h) : [];

const pass = (h: P[], L: string) => scoreLetter(h, L as never).score >= MATCH_THRESHOLD;
const pct = (n: number, d: number) => (d ? ((100 * n) / d).toFixed(1) + '%' : '-').padStart(7);

console.log(`negatives: in-between ${inBetween.length}, relaxed ${relaxed.length}, unrecognized ${others.length}, recorded ${recorded.length}\n`);
console.log('letter  in-between(other)  in-between(near end)  relaxed  unrecognized  recorded');
const tot = { far: 0, near: 0, rel: 0, oth: 0 };
for (const L of STILL_LETTERS) {
  const far = inBetween.filter((n) => !n.ends.includes(L) && pass(n.h, L)).length;
  const nearPool = inBetween.filter((n) => n.ends.includes(L));
  const near = nearPool.filter((n) => pass(n.h, L)).length;
  const rel = relaxed.filter((h) => pass(h, L)).length, oth = others.filter((h) => pass(h, L)).length;
  tot.far += far; tot.near += near; tot.rel += rel; tot.oth += oth;
  const rec = recorded.filter((h) => pass(h, L)).length;
  console.log(`  ${L}     ${pct(far, inBetween.length - nearPool.length)}            ${pct(near, nearPool.length)}         ${pct(rel, relaxed.length)}  ${pct(oth, others.length)}     ${pct(rec, recorded.length)}`);
}
const any = (hs: P[][]) => hs.filter((h) => STILL_LETTERS.some((L) => pass(h, L))).length;
console.log(`\nany letter confirms: in-between ${pct(any(inBetween.map((n) => n.h)), inBetween.length)}, relaxed ${pct(any(relaxed), relaxed.length)}, unrecognized ${pct(any(others), others.length)}, recorded ${pct(any(recorded), recorded.length)}`);
