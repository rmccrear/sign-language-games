import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { loadView } from '@sign-language-games/shared';
import type { HandLandmarks } from './useHandTracker';
import {
  loadVision,
  preloadHandTracker,
  useHandTracker,
  useHandTrackerLoad,
} from './useHandTracker';
import { useWebcam } from './useWebcam';

export type HandCameraProps = {
  onHand?: (hand: HandLandmarks | null, handedness: 'Left' | 'Right' | null) => void;
  highlight?: 'none' | 'good' | 'bad';
  size?: number;
  /** Show a small tracker diagnostics badge (fps, status). */
  debug?: boolean;
  /** No hand is expected right now (reading, or between scenes): say so instead of asking for one. */
  idle?: boolean;
  /** Motion trail to draw (raw landmark coordinates). */
  trail?: readonly { x: number; y: number }[];
  children?: ReactNode;
  /** Sit at the top of a row instead of centred in it. */
  alignTop?: boolean;
};

type Highlight = 'none' | 'good' | 'bad';

const BORDER_COLORS: Record<Highlight, string> = {
  none: '#94A3B8',
  good: '#34D399',
  bad: '#FF7A6B',
};

const SKELETON_COLORS: Record<Highlight, string> = {
  none: '#7DD3FC',
  good: '#34D399',
  bad: '#FF7A6B',
};

/** Webcam video is 640x480 (4:3) — keep the container and canvas in the same space. */
const VIDEO_WIDTH = 640;
const VIDEO_HEIGHT = 480;
/** The frame is always 4:3, exactly like the video stream. */
const ASPECT_RATIO = 4 / 3;

/** How often the time-dependent load view (warmup easing, slow warnings) refreshes. */
const LOAD_TICK_MS = 500;

/** How long to keep reporting an empty frame after the hand leaves (longer than the hold's grace period). */
const LOST_HAND_MS = 600;

/** How long a hand must be tracked before the video goes away, so one false detection does not hide it. */
const FOUND_HAND_MS = 300;

/**
 * How long without a hand before the video returns with a "move it back" hint.
 * The tracker misses hands that fill the frame. Long enough that dropping a
 * hand between signs does not bring the video back.
 */
const MISSING_HAND_MS = 3000;

/** Absolute-fill style (this react-native version lacks absoluteFillObject). */
const ABSOLUTE_FILL = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
} as const;

/**
 * Webcam view that helps the player get their hand in frame: it starts as a
 * mirrored video, then shows only the hand marks once a hand has been found.
 * The video returns if the hand goes missing for a while.
 * Web only; on native we render a friendly card.
 */
export function HandCamera(props: HandCameraProps) {
  if (Platform.OS !== 'web') {
    return (
      <View style={styles.nativeCard}>
        <Text style={styles.nativeTitle}>Webcam practice works in the web version</Text>
        <Text style={styles.nativeBody}>
          Open this activity in a browser to practice signs with your camera.
        </Text>
      </View>
    );
  }

  return <WebHandCamera {...props} />;
}

function WebHandCamera({
  onHand,
  highlight = 'none',
  size,
  debug = false,
  idle = false,
  trail,
  children,
  alignTop = false,
}: HandCameraProps) {
  const {
    videoRef,
    status: cameraStatus,
    error: cameraError,
    retry: retryCamera,
  } = useWebcam(true);

  // Always enabled: the detect loop waits for the video itself, so the model
  // download and the camera permission prompt run in parallel.
  const {
    status: trackerStatus,
    error: trackerError,
    hand,
    handedness,
    fps,
  } = useHandTracker(videoRef, { enabled: true });

  const load = useHandTrackerLoad();

  // Re-render every 500ms while loading so the warmup easing / slow warnings move.
  const [, setTick] = useState(0);
  useEffect(() => {
    if (trackerStatus === 'ready') return;
    const id = setInterval(() => setTick((t) => t + 1), LOAD_TICK_MS);
    return () => clearInterval(id);
  }, [trackerStatus]);

  const trackingReady = trackerStatus === 'ready';

  const [handFound, setHandFound] = useState(false);
  const [handMissing, setHandMissing] = useState(false);
  const handVisible = hand !== null;
  useEffect(() => {
    if (!trackingReady) return;
    if (handVisible) {
      const id = setTimeout(() => {
        setHandFound(true);
        setHandMissing(false);
      }, FOUND_HAND_MS);
      return () => clearTimeout(id);
    }
    if (idle) {
      setHandMissing(false);
      return;
    }
    const id = setTimeout(() => {
      setHandFound(false);
      setHandMissing(true);
    }, MISSING_HAND_MS);
    return () => clearTimeout(id);
  }, [trackingReady, handVisible, idle]);
  const showVideo = trackingReady && !handFound;

  const view = loadView(load, Date.now());

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [connections, setConnections] = useState<Array<readonly [number, number]>>([]);

  // The connection graph lives on the lazily loaded vision module (CDN, at runtime).
  useEffect(() => {
    let cancelled = false;

    void loadVision()
      .then((vision) => {
        if (cancelled) return;
        const raw = vision.HandLandmarker.HAND_CONNECTIONS as unknown as ReadonlyArray<any>;
        const pairs: Array<readonly [number, number]> = [];
        for (const c of raw ?? []) {
          if (Array.isArray(c)) {
            pairs.push([Number(c[0]), Number(c[1])] as const);
          } else if (c && typeof c.start === 'number' && typeof c.end === 'number') {
            pairs.push([Number(c.start), Number(c.end)] as const);
          }
        }
        setConnections(pairs);
      })
      .catch(() => {
        // Drawing simply falls back to joints only.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Notify the parent whenever the tracked hand changes (ref keeps it stable).
  const onHandRef = useRef(onHand);
  onHandRef.current = onHand;
  useEffect(() => {
    onHandRef.current?.(hand, handedness);
    if (hand) return;
    // The tracker reports a lost hand only once, but the sign input fades scores
    // and drops an unfinished hold over several empty frames. Keep sending them
    // briefly so "I see your hand" clears and a hold cannot resume later.
    const interval = setInterval(() => onHandRef.current?.(null, null), 33);
    const timeout = setTimeout(() => clearInterval(interval), LOST_HAND_MS);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [hand, handedness]);

  // Draw the 21 landmarks + bones onto the canvas (only once tracking is ready).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (trackerStatus !== 'ready') return;

    // Motion trail: drawn even when the hand is briefly missing, so an
    // in-progress J/Z stroke stays visible between dropped frames.
    if (trail && trail.length >= 2) {
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(trail[0].x * w, trail[0].y * h);
      for (let i = 1; i < trail.length; i += 1) {
        ctx.lineTo(trail[i].x * w, trail[i].y * h);
      }
      ctx.stroke();
    }

    if (!hand || hand.length < 21) return;

    const color = SKELETON_COLORS[highlight];

    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const [a, b] of connections) {
      const pa = hand[a];
      const pb = hand[b];
      if (!pa || !pb) continue;
      ctx.beginPath();
      ctx.moveTo(pa.x * w, pa.y * h);
      ctx.lineTo(pb.x * w, pb.y * h);
      ctx.stroke();
    }

    ctx.fillStyle = color;
    for (let i = 0; i < hand.length; i += 1) {
      const p = hand[i];
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, i === 0 ? 13 : 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [hand, connections, highlight, trackerStatus, trail]);

  // Sign Stories on phones can render the camera only 150px wide, so tighten spacing.
  const compact = size != null && size < 200;

  const statusText = (() => {
    if (cameraStatus === 'requesting') return 'Starting camera…';
    if (cameraStatus === 'denied') {
      // The small frame in Sign Stories has no room for the full sentence.
      return compact
        ? 'Camera is blocked. Allow it in your browser.'
        : (cameraError ?? 'Camera permission denied.');
    }
    if (cameraStatus === 'unsupported') {
      return cameraError ?? 'Webcam is not supported in this browser.';
    }
    if (cameraStatus === 'error') return cameraError ?? 'Could not start the camera.';

    if (cameraStatus === 'ready') {
      if (trackerStatus === 'error') return trackerError ?? 'Could not load hand tracking.';
      if (trackerStatus === 'ready' && !hand) {
        if (idle) return 'Rest your hand for now';
        return handMissing
          ? "Can't see your hand? Move it back a little ✋"
          : 'Hold your hand up to the camera ✋';
      }
    }

    return null;
  })();

  const cameraLine =
    cameraStatus === 'ready'
      ? 'Camera ready ✓'
      : cameraStatus === 'error'
        ? (cameraError ?? 'Camera unavailable')
        : 'Waiting for camera permission…';

  const barFillStyle: ViewStyle = {
    width: `${view.percent}%`,
    transition: 'width 300ms ease',
  } as unknown as ViewStyle;

  // The outer box is exactly the 4:3 frame: fixed width when `size` is given,
  // otherwise the full available width capped at 640 — never a larger dark box.
  const sizeStyle: ViewStyle =
    size != null ? { width: size } : { width: '100%', maxWidth: 640 };

  return (
    <View
      style={[
        styles.container,
        sizeStyle,
        { borderColor: BORDER_COLORS[highlight] },
        alignTop ? { alignSelf: 'flex-start' } : null,
      ]}
    >
      {/*
        Keeps feeding the hand tracker after it fades out. Use opacity, not
        display: none, which can make browsers stop decoding frames.
      */}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        aria-hidden
        style={{ ...videoStyle, opacity: showVideo ? 1 : 0 }}
      />
      {/* Mirrored like the video, so the marks line up with it */}
      <canvas
        ref={canvasRef}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        style={canvasStyle}
      />

      {!trackingReady ? (
        <View style={styles.loadingPanel}>
          <Text style={styles.loadingEmoji}>✋</Text>
          <Text style={styles.loadingLabel}>{view.label}</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, barFillStyle]} />
          </View>
          <Text style={styles.percentText}>{`${view.percent}%`}</Text>
          {view.detail != null ? (
            <Text style={styles.detailText}>{view.detail}</Text>
          ) : null}
          <Text style={styles.cameraText}>{cameraLine}</Text>
          {trackerStatus === 'error' || load.phase === 'error' ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                preloadHandTracker();
                if (typeof window !== 'undefined') window.location.reload();
              }}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {debug ? (
        <View style={styles.debugBadge} pointerEvents="none">
          <Text style={styles.debugText}>{`${fps} fps · ${trackerStatus}`}</Text>
        </View>
      ) : null}

      {trackingReady && statusText ? (
        <View
          style={[
            styles.statusOverlay,
            compact && styles.statusOverlayCompact,
            // A game draws its own status at the bottom: keep clear of it.
            children != null && styles.statusOverlayTop,
            children != null && debug && styles.statusOverlayBelowBadge,
          ]}
          pointerEvents="box-none"
        >
          <Text style={[styles.statusText, compact && styles.statusTextCompact]}>
            {statusText}
          </Text>
          {cameraStatus === 'error' || cameraStatus === 'denied' ? (
            <Pressable
              accessibilityRole="button"
              onPress={retryCamera}
              style={[styles.retryButton, compact && styles.retryButtonCompact]}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {children ? (
        <View style={styles.overlay} pointerEvents="box-none">
          {children}
        </View>
      ) : null}
    </View>
  );
}

const videoStyle: CSSProperties = {
  ...ABSOLUTE_FILL,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  transform: 'scaleX(-1)',
  pointerEvents: 'none',
  transition: 'opacity 250ms ease',
};

const canvasStyle: CSSProperties = {
  ...ABSOLUTE_FILL,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  transform: 'scaleX(-1)',
  pointerEvents: 'none',
};

const styles = StyleSheet.create({
  nativeCard: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 360,
  },
  nativeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 6,
  },
  nativeBody: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
  },
  container: {
    position: 'relative',
    alignSelf: 'center',
    aspectRatio: ASPECT_RATIO,
    overflow: 'hidden',
    borderRadius: 20,
    borderWidth: 3,
    backgroundColor: '#1f2235',
  },
  loadingPanel: {
    ...ABSOLUTE_FILL,
    backgroundColor: '#1f2235',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingEmoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  loadingLabel: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
    textAlign: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.15)',
    overflow: 'hidden',
    marginTop: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: '#f2c14e',
  },
  percentText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
  },
  detailText: {
    color: '#CBD5E1',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },
  cameraText: {
    color: '#CBD5E1',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 10,
  },
  retryButton: {
    marginTop: 8,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: '#f2c14e',
  },
  retryButtonCompact: {
    marginTop: 4,
  },
  retryText: {
    color: '#1f2235',
    fontSize: 14,
    fontWeight: '700',
  },
  debugBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  debugText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  statusOverlay: {
    ...ABSOLUTE_FILL,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  statusOverlayCompact: {
    padding: 6,
  },
  statusOverlayBelowBadge: {
    paddingTop: 36,
  },
  statusOverlayTop: {
    justifyContent: 'flex-start',
    padding: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  statusTextCompact: {
    fontSize: 11,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  overlay: {
    ...ABSOLUTE_FILL,
  },
});

export default HandCamera;
