#!/usr/bin/env bun
/**
 * fw: send one prompt to a Fireworks model and print the reply.
 *
 * Lets Claude (or you) delegate work to Fireworks models without rerouting
 * Claude Code itself. Uses the Fireworks OpenAI-compatible Chat Completions API.
 *
 * Key lookup order (never printed, never written to disk):
 *   1. $FIREWORKS_API_KEY
 *   2. macOS Keychain item stored by `nexus login` (service FireworksAI)
 *
 * Usage:
 *   bun scripts/fw.ts "Write 3 story choices for ..."
 *   echo "prompt" | bun scripts/fw.ts
 *   bun scripts/fw.ts --system "You are terse." --json "..."   # JSON-object output
 *   bun scripts/fw.ts --model auto --max-tokens 2000 "..."
 *   bun scripts/fw.ts --file prompt.md
 */

const BASE_URL = process.env.FIREWORKS_BASE_URL ?? "https://api.fireworks.ai/inference/v1";

type Args = { model: string; system?: string; json: boolean; maxTokens: number; temperature?: number; prompt: string };

async function parseArgs(argv: string[]): Promise<Args> {
  const a: Args = { model: process.env.FIREWORKS_MODEL ?? "auto", json: false, maxTokens: 4096, prompt: "" };
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i] ?? "";
    /** The value after the current flag; a flag given last, with no value, is an error. */
    const value = (): string => {
      const next = argv[++i];
      if (next === undefined) {
        console.error(`fw: ${v} needs a value`);
        process.exit(2);
      }
      return next;
    };
    if (v === "--model" || v === "-m") a.model = value();
    else if (v === "--system" || v === "-s") a.system = value();
    else if (v === "--json") a.json = true;
    else if (v === "--max-tokens") a.maxTokens = Number(value());
    else if (v === "--temperature" || v === "-t") a.temperature = Number(value());
    else if (v === "--file" || v === "-f") rest.push(await Bun.file(value()).text());
    else if (v === "--help" || v === "-h") {
      console.log("usage: bun scripts/fw.ts [--model auto] [--system TEXT] [--json] [--max-tokens N] [--temperature T] [--file F] [PROMPT]");
      process.exit(0);
    } else rest.push(v);
  }
  a.prompt = rest.join(" ").trim();
  if (!a.prompt && !process.stdin.isTTY) a.prompt = (await Bun.stdin.text()).trim();
  if (!a.prompt) {
    console.error("fw: no prompt given (pass as argument, --file, or stdin)");
    process.exit(2);
  }
  return a;
}

async function getKey(): Promise<string> {
  if (process.env.FIREWORKS_API_KEY) return process.env.FIREWORKS_API_KEY;
  if (process.platform === "darwin") {
    const p = Bun.spawnSync(["security", "find-generic-password", "-s", "FireworksAI", "-a", "fireworks-api-key", "-w"]);
    const key = p.stdout.toString().trim();
    if (p.exitCode === 0 && key) return key;
  }
  console.error("fw: no Fireworks key. Run `nexus login`, or set FIREWORKS_API_KEY.");
  process.exit(2);
}

const args = await parseArgs(process.argv.slice(2));
const key = await getKey();

const messages = [
  ...(args.system ? [{ role: "system", content: args.system }] : []),
  { role: "user", content: args.prompt },
];

const started = performance.now();
const res = await fetch(`${BASE_URL}/chat/completions`, {
  method: "POST",
  headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    model: args.model,
    messages,
    max_tokens: args.maxTokens,
    ...(args.temperature !== undefined ? { temperature: args.temperature } : {}),
    ...(args.json ? { response_format: { type: "json_object" } } : {}),
  }),
});

if (!res.ok) {
  console.error(`fw: HTTP ${res.status}: ${(await res.text()).slice(0, 1000)}`);
  process.exit(1);
}

const data: any = await res.json();
const choice = data.choices?.[0] ?? {};
const content: string = choice.message?.content ?? "";
console.log(content);
const reasoningChars = (choice.message?.reasoning_content ?? "").length;
if (choice.finish_reason === "length") {
  console.error(
    `[fw] WARNING: hit max_tokens (${args.maxTokens}); reply is truncated` +
      (reasoningChars ? ` (${reasoningChars} chars spent on reasoning)` : "") +
      ". Retry with a higher --max-tokens or a smaller task.",
  );
}
if (!content) console.error("[fw] WARNING: empty reply content");
const u = data.usage ?? {};
// Append a usage record for spend tracking (scripts/spend.ts). Never logs prompts or keys.
try {
  const { mkdirSync, appendFileSync } = await import("node:fs");
  const dir = new URL("../.fw/", import.meta.url).pathname;
  mkdirSync(dir, { recursive: true });
  appendFileSync(
    `${dir}usage.jsonl`,
    JSON.stringify({
      at: new Date().toISOString(),
      model: data.model ?? args.model,
      in: u.prompt_tokens ?? 0,
      out: u.completion_tokens ?? 0,
      secs: +((performance.now() - started) / 1000).toFixed(1),
      finish: choice.finish_reason ?? null,
    }) + "\n",
  );
} catch {}
console.error(
  `[fw] model=${data.model ?? args.model} in=${u.prompt_tokens ?? "?"} out=${u.completion_tokens ?? "?"} ${((performance.now() - started) / 1000).toFixed(1)}s`,
);
