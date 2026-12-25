import { useEffect, useState, useSyncExternalStore } from 'react';
import type { RefObject } from 'react';
import {
  initialLoadSnapshot,
  toFrame,
  type LoadSnapshot,
} from '@sign-language-games/shared';

/**
 * Hand-landmark contract (mirrors @sign-language-games/shared hand.ts).
 * 21 points, x/y normalized to the image (0..1, y grows DOWN),
 * z is relative depth (smaller = closer to camera).
 */
export type Landmark = { x: number; y: number; z: number };
/** Exactly 21 landmarks in MediaPipe order. */
export type HandLandmarks = readonly Landmark[];

import type {
  HandLandmarker as HandLandmarkerInstance,
  HandLandmarkerResult,
} from '@mediapipe/tasks-vision';

export type HandTrackerStatus = 'idle' | 'loading' | 'ready' | 'error';

export type UseHandTrackerResult = {
  status: HandTrackerStatus;
  error: string | null;
  hand: HandLandmarks | null;
  handedness: 'Left' | 'Right' | null;
  fps: number;
};

/* ------------------------------------------------------------------ *
 * Self-hosted MediaPipe assets (apps/web/public/mediapipe/).
 * Everything is served same-origin: no CDN, no third-party round trip.
 * ------------------------------------------------------------------ */

/**
 * The MediaPipe ESM bundle is fetched at runtime instead of being bundled:
 * its own code performs a dynamic import that Metro cannot parse
 * ("vision_bundle.mjs: Invalid call at line 1"). Nothing in this file may be a
 * runtime import of the package.
 */
export const MEDIAPIPE_ESM = '/mediapipe/vision_bundle.mjs';
/** Imports MEDIAPIPE_ESM and hands it over on `window`: see loadVision(). */
const VISION_LOADER = '/vision-loader.mjs';
const WASM_LOADER_PATH = '/mediapipe/vision_wasm_internal.js';
const WASM_BINARY_PATH = '/mediapipe/vision_wasm_internal.wasm';
const MODEL_PATH = '/mediapipe/hand_landmarker.task';

/** Absolute, same-origin URL for a public asset path. */
function assetUrl(path: string): string {
  return new URL(path, window.location.origin).href;
}

/**
 * The pieces of the vision module this app actually touches, described
 * structurally so the package stays type-only and is never resolved by the
 * bundler. The fileset is passed as a plain object, so the module's
 * FilesetResolver is not part of the contract anymore.
 */
type VisionModule = {
  HandLandmarker: {
    createFromOptions(
      fileset: unknown,
      options: unknown,
    ): Promise<HandLandmarkerInstance>;
    HAND_CONNECTIONS: unknown;
  };
};

let visionPromise: Promise<VisionModule> | null = null;

/** Where vision-loader.mjs leaves the module it imported. */
type VisionWindow = Window & { __signVision?: VisionModule };

/**
 * Loads the vision bundle at runtime, out of Metro's sight, through a
 * same-origin module script (public/vision-loader.mjs). A plain <script> tag
 * needs no eval, so the site's Content-Security-Policy can forbid it.
 * Cached at module level so every consumer shares one network request.
 */
export function loadVision(): Promise<VisionModule> {
  if (!visionPromise) {
    visionPromise = new Promise<VisionModule>((resolve, reject) => {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = assetUrl(VISION_LOADER);
      script.onload = () => {
        const vision = (window as VisionWindow).__signVision;
        if (vision) resolve(vision);
        else reject(new Error('The hand-tracking code loaded but did not start.'));
      };
      script.onerror = () => reject(new Error('Could not load the hand-tracking code.'));
      document.head.appendChild(script).remove(); // a fetched module still runs once detached
    }).catch((err) => {
      visionPromise = null; // let a later mount retry
      throw err;
    });
  }
  return visionPromise;
}

/* ------------------------------------------------------------------ *
 * Module-level load store: byte progress + phase, shared by every screen
 * (the loading UI subscribes to it through useHandTrackerLoad()).
 * ------------------------------------------------------------------ */

let loadSnapshot: LoadSnapshot = initialLoadSnapshot;
const loadListeners = new Set<() => void>();

function setLoad(patch: Partial<LoadSnapshot>): void {
  loadSnapshot = { ...loadSnapshot, ...patch };
  for (const listener of loadListeners) listener();
}

export function getLoadSnapshot(): LoadSnapshot {
  return loadSnapshot;
}

export function subscribeLoad(listener: () => void): () => void {
  loadListeners.add(listener);
  return () => {
    loadListeners.delete(listener);
  };
}

export function useHandTrackerLoad(): LoadSnapshot {
  return useSyncExternalStore(subscribeLoad, getLoadSnapshot, getLoadSnapshot);
}

/** Byte-progress notifications are throttled to ~10 Hz. */
const BYTE_NOTIFY_INTERVAL_MS = 100;

let lastByteNotifyAt = 0;
let pendingBytes: { engineBytes?: number; modelBytes?: number } | null = null;
let byteFlushTimer: ReturnType<typeof setTimeout> | null = null;

/** Push any pending byte counts into the store immediately. */
function flushBytes(): void {
  if (byteFlushTimer != null) {
    clearTimeout(byteFlushTimer);
    byteFlushTimer = null;
  }
  const patch = pendingBytes;
  pendingBytes = null;
  if (!patch) return;
  lastByteNotifyAt = Date.now();
  setLoad(patch);
}

function reportBytes(patch: { engineBytes?: number; modelBytes?: number }): void {
  pendingBytes = { ...(pendingBytes ?? {}), ...patch };
  const elapsed = Date.now() - lastByteNotifyAt;
  if (elapsed >= BYTE_NOTIFY_INTERVAL_MS) {
    flushBytes();
    return;
  }
  if (byteFlushTimer == null) {
    byteFlushTimer = setTimeout(flushBytes, BYTE_NOTIFY_INTERVAL_MS - elapsed);
  }
}

function resetByteThrottle(): void {
  if (byteFlushTimer != null) {
    clearTimeout(byteFlushTimer);
    byteFlushTimer = null;
  }
  pendingBytes = null;
  lastByteNotifyAt = 0;
}

/* ------------------------------------------------------------------ *
 * Streaming download with real byte progress.
 * ------------------------------------------------------------------ */

async function fetchWithProgress(
  url: string,
  onBytes: (loaded: number) => void,
): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Could not download ${url} (HTTP ${res.status}).`);
  }

  if (!res.body) {
    const buf = await res.arrayBuffer();
    onBytes(buf.byteLength);
    return new Uint8Array(buf);
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    chunks.push(value);
    loaded += value.byteLength;
    onBytes(loaded);
  }

  const out = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  onBytes(loaded);
  return out;
}

/**
 * A BlobPart must be backed by a plain ArrayBuffer (never a SharedArrayBuffer),
 * so copy the bytes into one before handing them to URL.createObjectURL.
 */
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

/**
 * Inference runs every animation frame, but React state updates less often:
 * at most about 30 updates a second. The 8 ms of slack matters: with a limit of
 * exactly 1000 / 30, a 30 fps camera frame that arrives slightly early is
 * skipped, which drops the rate to about 19 and hides fast strokes (J, Z).
 */
const MIN_STATE_INTERVAL_MS = 1000 / 30 - 8;
const FPS_WINDOW_MS = 500;

/* ------------------------------------------------------------------ *
 * Shared HandLandmarker: one instance for the whole page session.
 * The module is fetched at runtime so native bundles never execute it.
 * ------------------------------------------------------------------ */

let landmarkerPromise: Promise<HandLandmarkerInstance> | null = null;
let warnedDetectFailure = false;

async function createLandmarker(): Promise<HandLandmarkerInstance> {
  resetByteThrottle();
  setLoad({
    phase: 'downloading',
    engineBytes: 0,
    modelBytes: 0,
    startedAt: Date.now(),
    warmupStartedAt: null,
    error: null,
  });

  try {
    // The engine (wasm binary), the model and the JS bundle all load at once.
    const [vision, wasmBytes, modelBytes] = await Promise.all([
      loadVision(),
      fetchWithProgress(assetUrl(WASM_BINARY_PATH), (loaded) =>
        reportBytes({ engineBytes: loaded }),
      ),
      fetchWithProgress(assetUrl(MODEL_PATH), (loaded) =>
        reportBytes({ modelBytes: loaded }),
      ),
    ]);

    // Always land on the true final byte counts before leaving the download phase.
    flushBytes();
    setLoad({
      phase: 'warmup',
      warmupStartedAt: Date.now(),
      engineBytes: wasmBytes.byteLength,
      modelBytes: modelBytes.byteLength,
    });

    const wasmUrl = URL.createObjectURL(
      new Blob([toArrayBuffer(wasmBytes)], { type: 'application/wasm' }),
    );
    const fileset = { wasmLoaderPath: assetUrl(WASM_LOADER_PATH), wasmBinaryPath: wasmUrl };

    const makeOptions = (delegate: 'GPU' | 'CPU') => ({
      baseOptions: {
        // A fresh copy per attempt: the runtime takes ownership of the buffer.
        modelAssetBuffer: new Uint8Array(modelBytes),
        delegate,
      },
      runningMode: 'VIDEO' as const,
      numHands: 1,
    });

    let landmarker: HandLandmarkerInstance;
    try {
      try {
        landmarker = await vision.HandLandmarker.createFromOptions(
          fileset,
          makeOptions('GPU'),
        );
      } catch (err) {
        // Some browsers/GPUs cannot create a WebGL context; fall back to CPU.
        console.warn('Hand tracker: GPU start failed, using CPU.', err);
        landmarker = await vision.HandLandmarker.createFromOptions(
          fileset,
          makeOptions('CPU'),
        );
      }
    } finally {
      // The engine has been read (or has failed) by now: free the 15 MB copy.
      URL.revokeObjectURL(wasmUrl);
    }

    setLoad({ phase: 'ready', error: null });
    return landmarker;
  } catch (err) {
    flushBytes();
    const message =
      err instanceof Error ? err.message : 'Could not load the hand tracking model.';
    setLoad({ phase: 'error', error: message });
    throw err;
  }
}

function acquireLandmarker(): Promise<HandLandmarkerInstance> {
  if (!landmarkerPromise) {
    landmarkerPromise = createLandmarker().catch((err) => {
      landmarkerPromise = null; // let a later call retry
      throw err;
    });
  }
  return landmarkerPromise;
}

/**
 * Kick off the download/warmup as early as possible (e.g. on app start), so the
 * model is already warm by the time a screen mounts a HandCamera. Never throws:
 * the outcome is reported through the load store.
 */
export function preloadHandTracker(): void {
  if (typeof window === 'undefined') return;
  acquireLandmarker().catch(() => {
    // The failure is already recorded in the load snapshot; a later call retries.
  });
}

/* ------------------------------------------------------------------ */

export function useHandTracker(
  videoRef: RefObject<HTMLVideoElement | null>,
  opts?: { enabled?: boolean },
): UseHandTrackerResult {
  const enabled = opts?.enabled ?? true;

  const [status, setStatus] = useState<HandTrackerStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [hand, setHand] = useState<HandLandmarks | null>(null);
  const [handedness, setHandedness] = useState<'Left' | 'Right' | null>(null);
  const [fps, setFps] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setStatus('idle');
      setError(null);
      setHand(null);
      setHandedness(null);
      setFps(0);
      return;
    }

    if (typeof window === 'undefined' || typeof requestAnimationFrame === 'undefined') {
      setStatus('error');
      setError('Hand tracking is only available in a browser.');
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let landmarker: HandLandmarkerInstance | null = null;
    let lastVideoTime = -1;
    let lastTimestamp = 0;
    let lastStateEmit = 0;
    let frameCount = 0;
    let fpsWindowStart = performance.now();

    setStatus('loading');
    setError(null);

    const loop = () => {
      if (cancelled) return;
      rafId = requestAnimationFrame(loop);

      const video = videoRef.current;
      if (!video || !landmarker) return;
      if (video.readyState < 2) return;
      if (video.currentTime === lastVideoTime) return;
      lastVideoTime = video.currentTime;

      const now = performance.now();
      const timestamp = Math.max(now, lastTimestamp + 1);
      lastTimestamp = timestamp;

      let result: HandLandmarkerResult;
      try {
        result = landmarker.detectForVideo(video, timestamp);
      } catch (err) {
        // Skip this frame and keep the loop alive, but say so once: a tracker
        // that fails on every frame otherwise looks like "no hand" forever.
        if (!warnedDetectFailure) {
          warnedDetectFailure = true;
          console.warn('Hand tracker: a frame failed.', err);
        }
        return;
      }

      frameCount += 1;
      const elapsed = now - fpsWindowStart;
      if (elapsed >= FPS_WINDOW_MS) {
        setFps(Math.round((frameCount * 1000) / elapsed));
        frameCount = 0;
        fpsWindowStart = now;
      }

      const rawLandmarks = result.landmarks?.[0];
      let nextHand: HandLandmarks | null = null;
      let nextHandedness: 'Left' | 'Right' | null = null;

      if (rawLandmarks && rawLandmarks.length >= 21) {
        // Phones held upright give a tall video: use the 4:3 part on screen.
        nextHand = toFrame(rawLandmarks, video.videoWidth, video.videoHeight);
        const label = result.handedness?.[0]?.[0]?.categoryName;
        nextHandedness = label === 'Left' || label === 'Right' ? label : null;
      }

      if (now - lastStateEmit >= MIN_STATE_INTERVAL_MS) {
        lastStateEmit = now;
        setHand(nextHand);
        setHandedness(nextHandedness);
      }
    };

    void (async () => {
      try {
        const created = await acquireLandmarker();
        if (cancelled) return;
        landmarker = created;
        setStatus('ready');
        rafId = requestAnimationFrame(loop);
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        setError(
          err instanceof Error ? err.message : 'Could not load the hand tracking model.',
        );
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      landmarker = null;
      // The shared landmarker stays alive for the whole page session, so
      // navigating between screens never re-downloads or re-initializes it.
    };
  }, [enabled, videoRef]);

  return { status, error, hand, handedness, fps };
}

export default useHandTracker;
