#!/usr/bin/env bun
/**
 * fw-apply: write files from a Fireworks JSON reply into the repo.
 *
 * Expects {"files":[{"path":"rel/path","content":"..."}],"notes":"..."}.
 * Refuses absolute paths, `..` escapes, secret-looking files, and the
 * folders whose contents run by themselves (.git hooks, CI workflows, tooling).
 *
 *   bun scripts/fw.ts --json --file task.md > out.json
 *   bun scripts/fw-apply.ts out.json [--dry-run]
 */
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve, relative, isAbsolute } from "node:path";

const [file, ...flags] = process.argv.slice(2);
const dry = flags.includes("--dry-run");
if (!file) {
  console.error("usage: bun scripts/fw-apply.ts <reply.json> [--dry-run]");
  process.exit(2);
}

const raw = (await Bun.file(file).text()).trim();
let data: { files?: { path: string; content: string }[]; notes?: string };
try {
  data = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, ""));
} catch (e) {
  console.error(`fw-apply: reply is not valid JSON (${(e as Error).message}); ${raw.length} chars`);
  process.exit(1);
}

const root = resolve(import.meta.dir, "..");
const blocked = /(^|\/)(\.env(\..*)?|\.dev\.vars)$/; // .env.example / .dev.vars.example are fine
// Files that run code on this machine or in CI without anyone importing them.
const executes = /^(\.git|\.github|\.husky|\.claude|node_modules)(\/|$)/;
for (const f of data.files ?? []) {
  const target = resolve(root, f.path);
  const rel = relative(root, target);
  if (
    isAbsolute(f.path) ||
    rel.startsWith("..") ||
    executes.test(rel) ||
    (blocked.test(rel) && !rel.endsWith(".example"))
  ) {
    console.error(`skip  ${f.path} (outside repo, secret file, or git/CI/tooling folder)`);
    continue;
  }
  const verb = existsSync(target) ? "over " : "write";
  console.log(`${verb} ${rel} (${f.content.length} chars)`);
  if (!dry) {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, f.content);
  }
}
if (data.notes) console.log(`\nnotes: ${data.notes}`);
