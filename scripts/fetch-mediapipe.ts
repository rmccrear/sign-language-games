#!/usr/bin/env bun
/**
 * Puts the MediaPipe hand-tracking runtime + model in apps/web/public/mediapipe
 * so the app serves them from its own origin (Cloudflare edge) instead of
 * jsDelivr + Google Storage. Runtime files come from the installed npm package;
 * the model is downloaded once (Apache-2.0, Google MediaPipe) and cached.
 * Output is gitignored; `bun run export` / `bun run dev` in apps/web run this.
 */
import { existsSync, mkdirSync, copyFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

const root = join(import.meta.dir, "..");
const out = join(root, "apps/web/public/mediapipe");
const pkgJson = Bun.resolveSync("@mediapipe/tasks-vision/package.json", join(root, "apps/web"));
const pkg = dirname(pkgJson);
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

mkdirSync(out, { recursive: true });
for (const [src, dest] of [
  ["vision_bundle.mjs", "vision_bundle.mjs"],
  ["wasm/vision_wasm_internal.js", "vision_wasm_internal.js"],
  ["wasm/vision_wasm_internal.wasm", "vision_wasm_internal.wasm"],
]) {
  copyFileSync(join(pkg, src), join(out, dest));
}

const model = join(out, "hand_landmarker.task");
if (!existsSync(model) || statSync(model).size < 1_000_000) {
  const res = await fetch(MODEL_URL);
  if (!res.ok) throw new Error(`model download failed: ${res.status}`);
  await Bun.write(model, await res.arrayBuffer());
}

const version = (await Bun.file(pkgJson).json()).version;
for (const f of ["vision_bundle.mjs", "vision_wasm_internal.js", "vision_wasm_internal.wasm", "hand_landmarker.task"]) {
  console.log(`[mediapipe ${version}] ${f} ${statSync(join(out, f)).size} bytes`);
}
