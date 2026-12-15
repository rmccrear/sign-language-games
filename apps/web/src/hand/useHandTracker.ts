import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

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

const WASM_FILESET_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm';
const MODEL_ASSET_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

/**
 * The MediaPipe ESM bundle is fetched from a CDN at runtime instead of being
 * bundled: its own code performs a dynamic import that Metro cannot parse
 * ("vision_bundle.mjs: Invalid call at line 1"). Nothing in this file may be a
 * runtime import of the package.
 */
export const MEDIAPIPE_ESM =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/vision_bundle.mjs';

/**
 * The pieces of the vision module this app actually touches, described
 * structurally so the package stays type-only and is never resolved by the
 * bundler.
 */
type VisionModule = {
  FilesetResolver: {
    forVisionTasks(basePath: string): Promise<unknown>;
  };
  HandLandmarker: {
    createFromOptions(
      filesetResolver: unknown,
      options: unknown,
    ): Promise<HandLandmarkerInstance>;
    HAND_CONNECTIONS: unknown;
  };
};

let visionPromise: Promise<VisionModule> | null = null;

/**
 * Loads the vision bundle from the CDN using a runtime import Metro can never
 * see (the specifier is opaque to the bundler). Cached at module level so every
 * consumer shares one network request.
 */
export function loadVision(): Promise<VisionModule> {
  if (!visionPromise) {
    const nativeImport = new Function('u', 'return import(u)') as (
      u: string,
    ) => Promise<unknown>;

    visionPromise = nativeImport(MEDIAPIPE_ESM)
      .then((mod) => mod as VisionModule)
      .catch((err) => {
        visionPromise = null; // let a later mount retry
        throw err;
      });
  }
  return visionPromise;
}

/** Inference runs every animation frame, but React state only updates ~30x/s. */
const MIN_STATE_INTERVAL_MS = 1000 / 30;
const FPS_WINDOW_MS = 500;

/* ------------------------------------------------------------------ *
 * Shared HandLandmarker: one instance for every hook consumer.
 * The module is fetched at runtime so native bundles never execute it.
 * ------------------------------------------------------------------ */

let landmarkerPromise: Promise<HandLandmarkerInstance> | null = null;
let landmarkerUsers = 0;

async function createLandmarker(): Promise<HandLandmarkerInstance> {
  const vision = await loadVision();
  const fileset = await vision.FilesetResolver.forVisionTasks(WASM_FILESET_URL);

  const options = {
    baseOptions: { modelAssetPath: MODEL_ASSET_URL, delegate: 'GPU' as const },
    runningMode: 'VIDEO' as const,
    numHands: 1,
  };

  try {
    return await vision.HandLandmarker.createFromOptions(fileset, options);
  } catch {
    // Some browsers/GPUs cannot create a WebGL context; fall back to CPU.
    return await vision.HandLandmarker.createFromOptions(fileset, {
      ...options,
      baseOptions: { modelAssetPath: MODEL_ASSET_URL, delegate: 'CPU' as const },
    });
  }
}

function acquireLandmarker(): Promise<HandLandmarkerInstance> {
  if (!landmarkerPromise) {
    landmarkerPromise = createLandmarker().catch((err) => {
      landmarkerPromise = null; // let a later mount retry
      throw err;
    });
  }
  return landmarkerPromise;
}

function releaseLandmarker(): void {
  landmarkerUsers = Math.max(0, landmarkerUsers - 1);
  if (landmarkerUsers === 0 && landmarkerPromise) {
    const pending = landmarkerPromise;
    landmarkerPromise = null;
    void pending
      .then((landmarker) => {
        try {
          landmarker.close();
        } catch {
          // already closed
        }
      })
      .catch(() => {
        // never created
      });
  }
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
    landmarkerUsers += 1;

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
      } catch {
        return; // skip this frame, keep the loop alive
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
        nextHand = rawLandmarks.map((p) => ({ x: p.x, y: p.y, z: p.z }));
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
      releaseLandmarker();
    };
  }, [enabled, videoRef]);

  return { status, error, hand, handedness, fps };
}

export default useHandTracker;
