#!/usr/bin/env bun
/**
 * Plays Chatty Stories against the live model and reports how often it works.
 *
 *   bun scripts/chatty-eval.ts [turns] [--show]
 *
 * Uses the same key as scripts/fw.ts. Turns that fail fall back to the ready
 * scene, exactly as in the game, so the story always goes on.
 */
import type { Bindings } from "../apps/api/src/bindings";
import { writeChattyScene } from "../apps/api/src/chatty";
import { advance, endingOf, nextPlot, planTurn, readyScene, startChatty, STORY_PARTS, WORLDS } from "../packages/shared/src/chatty";

function getKey(): string {
  if (process.env.FIREWORKS_API_KEY) return process.env.FIREWORKS_API_KEY;
  const found = Bun.spawnSync(["security", "find-generic-password", "-s", "FireworksAI", "-a", "fireworks-api-key", "-w"]);
  const key = found.stdout.toString().trim();
  if (found.exitCode === 0 && key) return key;
  console.error("No Fireworks key. Run `nexus login`, or set FIREWORKS_API_KEY.");
  process.exit(2);
}

const turns = Number(process.argv.find((arg) => /^\d+$/.test(arg)) ?? 12);
const show = process.argv.includes("--show");

// Count the calls and note which models answered.
const realFetch = globalThis.fetch;
let calls: string[] = [];
globalThis.fetch = (async (...args: Parameters<typeof fetch>) => {
  const started = performance.now();
  const took = () => `${((performance.now() - started) / 1000).toFixed(1)}s`;
  try {
    const response = await realFetch(...args);
    const text = await response.text();
    const model = /"model":\s*"([^"]+)"/.exec(text)?.[1]?.split("/").pop() ?? `HTTP ${response.status}`;
    calls.push(`${model} ${took()}`);
    return new Response(text, { status: response.status });
  } catch (error) {
    calls.push(`cut off at ${took()}`);
    throw error;
  }
}) as typeof fetch;

const env = {
  FIREWORKS_BASE_URL: process.env.FIREWORKS_BASE_URL ?? "https://api.fireworks.ai/inference/v1",
  FIREWORKS_MODEL: process.env.FIREWORKS_MODEL ?? "auto",
  FIREWORKS_API_KEY: getKey(),
} as Bindings;

const MOVES = ["plot", "travel", "chat", "plot", "explore", "plot"] as const;
const times: number[] = [];
let live = 0;
let firstTry = 0;
let cued = 0;

for (let game = 0; times.length < turns; game += 1) {
  const world = WORLDS[game % WORLDS.length]!;
  let state = startChatty(world.id, STORY_PARTS[game % STORY_PARTS.length]!);
  for (let i = 0; i < 6 && times.length < turns; i += 1) {
    if (endingOf(state)) state = nextPlot(state);
    calls = [];
    const plan = planTurn(state);
    const started = performance.now();
    const result = await writeChattyScene(env, state);
    const seconds = (performance.now() - started) / 1000;
    times.push(seconds);
    const scene = result.ok ? result.scene : readyScene(plan);
    if (result.ok) {
      live += 1;
      if (calls.length === 1) firstTry += 1;
      if (scene.choices[0]!.cue) cued += 1;
    }
    console.log(`${world.id} ${plan.part}/${plan.kind} ${seconds.toFixed(1)}s ${result.ok ? "live" : `READY (${result.errors.join("; ")})`} [${calls.join(", ")}]`);
    if (show) {
      console.log(`  ${scene.prompt}`);
      for (const c of scene.choices) console.log(`   ${c.id} (${c.move}) ${c.text} -> ${c.result}`);
      if (scene.remember.length) console.log(`   remember: ${scene.remember.join(" / ")}`);
    }
    const move = MOVES[i]!;
    const choice = scene.choices.find((c) => c.move === move) ?? scene.choices.find((c) => c.move === "plot")!;
    if (show) console.log(`   => ${choice.id}`);
    state = advance(state, scene, choice.id);
  }
}

const sorted = [...times].sort((a, b) => a - b);
console.log(`\n${live}/${times.length} live, ${firstTry} on the first try, ${cued} with letter cues.`);
console.log(`Median ${sorted[Math.floor(sorted.length / 2)]!.toFixed(1)}s, slowest ${sorted.at(-1)!.toFixed(1)}s.`);
