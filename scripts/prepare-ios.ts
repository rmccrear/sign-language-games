#!/usr/bin/env bun
/**
 * Puts the files the iOS hand camera needs in apps/web/modules/hand-camera/ios:
 * Google's MediaPipe frameworks and the hand model the web app also uses.
 * Everything is checked against a fixed checksum, and the output is gitignored.
 *
 * Keep VERSION equal to @mediapipe/tasks-vision in apps/web, so both apps track
 * hands the same way. URLs and checksums come from Package.swift at that tag:
 * https://github.com/google-ai-edge/mediapipe/blob/v1.4.0/Package.swift
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const VERSION = "1.4.0";
const BASE = "https://dl.google.com/cpdc/20261211-085441";
const FRAMEWORKS = {
  MediaPipeTasksCommon: "9f97eae4fbf608692e7d412be9f5143542eedef42cac8a033b581d6a9d1ee9f6",
  MediaPipeTasksVision: "05de3d0dc8fe2ee7493c95562b9e6745e9749cff29dedcb7bd13c0cdbf86e62c",
};
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const MODEL_SHA256 = "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1";

const root = join(import.meta.dir, "..");
const ios = join(root, "apps/web/modules/hand-camera/ios");

const webVersion = (
  await Bun.file(Bun.resolveSync("@mediapipe/tasks-vision/package.json", join(root, "apps/web"))).json()
).version;
if (webVersion !== VERSION) {
  throw new Error(`The web app uses MediaPipe ${webVersion} but iOS uses ${VERSION}. Update scripts/prepare-ios.ts.`);
}

async function download(url: string, sha256: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} failed: ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const actual = createHash("sha256").update(bytes).digest("hex");
  if (actual !== sha256) throw new Error(`${url} has checksum ${actual}, expected ${sha256}`);
  return bytes;
}

async function framework(name: string, sha256: string): Promise<void> {
  const dir = join(ios, "Frameworks");
  const target = join(dir, `${name}.xcframework`);
  // The version file is written last, so a stopped download is done again.
  const stamp = join(dir, `${name}.version`);
  if (existsSync(target) && existsSync(stamp) && (await Bun.file(stamp).text()) === VERSION) return;
  mkdirSync(dir, { recursive: true });
  const temp = mkdtempSync(join(dir, ".download-"));
  try {
    const zip = join(temp, "framework.zip");
    writeFileSync(zip, await download(`${BASE}/${name}-${VERSION}.xcframework.zip`, sha256));
    const { exitCode, stderr } = Bun.spawnSync(["unzip", "-q", zip, "-d", temp]);
    if (exitCode !== 0) throw new Error(`Could not unzip ${name}: ${stderr}`);
    rmSync(target, { recursive: true, force: true });
    renameSync(join(temp, `${name}.xcframework`), target);
    writeFileSync(stamp, VERSION);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

async function model(): Promise<void> {
  const target = join(ios, "Resources/hand_landmarker.task");
  if (existsSync(target)) return;
  mkdirSync(join(ios, "Resources"), { recursive: true });
  writeFileSync(target, await download(MODEL_URL, MODEL_SHA256));
}

await Promise.all([
  ...Object.entries(FRAMEWORKS).map(([name, sha256]) => framework(name, sha256)),
  model(),
]);
console.log(`[ios] MediaPipe ${VERSION} and the hand model are ready`);
