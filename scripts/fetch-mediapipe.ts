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
/** SHA-256 of that file. Update it only together with MODEL_URL. */
const MODEL_SHA256 = "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1";

mkdirSync(out, { recursive: true });
const RUNTIME_FILES: readonly (readonly [src: string, dest: string])[] = [
  ["vision_bundle.mjs", "vision_bundle.mjs"],
  ["wasm/vision_wasm_internal.js", "vision_wasm_internal.js"],
  ["wasm/vision_wasm_internal.wasm", "vision_wasm_internal.wasm"],
];
for (const [src, dest] of RUNTIME_FILES) {
  copyFileSync(join(pkg, src), join(out, dest));
}

const sha256 = (bytes: ArrayBuffer | Uint8Array) => new Bun.CryptoHasher("sha256").update(bytes).digest("hex");

// The model runs in every visitor's browser, so a swapped or corrupted
// download must never be served: both a fresh download and a cached copy have
// to match the pinned digest.
const model = join(out, "hand_landmarker.task");
const cached = existsSync(model) && sha256(await Bun.file(model).arrayBuffer()) === MODEL_SHA256;
if (!cached) {
  const res = await fetch(MODEL_URL);
  if (!res.ok) throw new Error(`model download failed: ${res.status}`);
  const bytes = await res.arrayBuffer();
  const digest = sha256(bytes);
  if (digest !== MODEL_SHA256) {
    throw new Error(`model checksum mismatch: expected ${MODEL_SHA256}, got ${digest}. Not saved.`);
  }
  await Bun.write(model, bytes);
}

const version = (await Bun.file(pkgJson).json()).version;
for (const f of ["vision_bundle.mjs", "vision_wasm_internal.js", "vision_wasm_internal.wasm", "hand_landmarker.task"]) {
  console.log(`[mediapipe ${version}] ${f} ${statSync(join(out, f)).size} bytes`);
}
