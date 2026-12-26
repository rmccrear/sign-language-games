import { useEffect, useRef, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import {
  SIGN_LETTERS,
  asCameraSees,
  isMotionLetter,
  makeHand,
  makeMotionHand,
  toFrame,
  type HandLandmarks,
  type SignLetter,
} from '@sign-language-games/shared';
import {
  NativeHandCamera,
  blockedHosts,
  type HandCameraStatus,
  type HandEvent,
  type StatsEvent,
} from '../../modules/hand-camera';
import type { HandCameraProps } from './HandCamera';
import { copy } from '../copy/en';
import { Tappable } from '../ui/Tappable';
import { colors, fontSize, fontWeight, layout, radius, space } from '../ui/theme';

/**
 * iOS version of HandCamera.tsx (Metro picks this file on iOS). The camera and
 * hand tracking run in native code (modules/hand-camera), offline; the props
 * and the landmarks passed to onHand are the same as on the web.
 */

const BORDER_COLORS = { none: colors.nightLine, good: colors.good, bad: colors.bad } as const;
const SKELETON_COLORS = { none: colors.skeleton, good: colors.good, bad: colors.bad } as const;

/** Same timings as the web version: see HandCamera.tsx for the reasons. */
const FOUND_HAND_MS = 300;
const MISSING_HAND_MS = 3000;

/** How long a tapped debug letter is held: longer than the slowest hold in the game. */
const SIMULATED_HOLD_MS = 2500;
const SIMULATED_LOST_MS = 600;

export function HandCamera({
  onHand,
  onStats,
  highlight = 'none',
  size,
  debug = false,
  idle = false,
  trail,
  children,
  alignTop = false,
}: HandCameraProps & { onStats?: (stats: StatsEvent) => void }) {
  const [status, setStatus] = useState<HandCameraStatus>('loading');
  const [message, setMessage] = useState<string | null>(null);
  const [handVisible, setHandVisible] = useState(false);
  const [handFound, setHandFound] = useState(false);
  const [handMissing, setHandMissing] = useState(false);
  const [stats, setStats] = useState<StatsEvent | null>(null);
  const [blocked, setBlocked] = useState(0);

  useEffect(() => {
    if (!debug) return;
    const id = setInterval(() => setBlocked(blockedHosts().length), 1000);
    return () => clearInterval(id);
  }, [debug]);

  const onHandRef = useRef(onHand);
  onHandRef.current = onHand;

  const ready = status === 'ready';

  useEffect(() => {
    if (!ready) return;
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
  }, [ready, handVisible, idle]);

  const receive = ({ points, handedness, width, height }: HandEvent) => {
    if (points.length < 63) {
      setHandVisible(false);
      // Every empty frame is passed on, so holds and scores fade as they should.
      onHandRef.current?.(null, null);
      return;
    }
    const hand = [];
    for (let i = 0; i < 63; i += 3) {
      hand.push({ x: points[i] as number, y: points[i + 1] as number, z: points[i + 2] as number });
    }
    setHandVisible(true);
    // The camera picture is upright (3:4); the player sees its centred 4:3 crop.
    onHandRef.current?.(
      toFrame(hand, width, height),
      handedness === 'Left' || handedness === 'Right' ? handedness : null,
    );
  };

  // A camera that stops mid-sign sends no more frames, so let go of the hand here.
  useEffect(() => {
    if (ready) return;
    setHandVisible(false);
    onHandRef.current?.(null, null);
  }, [ready]);

  const compact = size != null && size < 200;

  const statusText = (() => {
    switch (status) {
      case 'requesting':
      case 'loading':
        return copy.camera.startingCamera;
      case 'denied':
        return compact ? copy.camera.ios.offCompact : copy.camera.ios.off;
      case 'unavailable':
        return copy.camera.ios.none;
      case 'interrupted':
        return copy.camera.ios.paused;
      case 'error':
        return message ?? copy.camera.cameraErrorFallback;
      case 'ready':
        if (handVisible) return null;
        if (idle) return copy.camera.restHand;
        return handMissing ? copy.camera.missingHand : copy.camera.holdHandUp;
    }
  })();

  const sizeStyle: ViewStyle = size != null ? { width: size } : { width: '100%', maxWidth: 640 };

  return (
    <View
      role="group"
      aria-label={copy.camera.cameraViewA11y}
      style={[
        styles.container,
        sizeStyle,
        { borderColor: BORDER_COLORS[highlight] },
        alignTop && styles.alignTop,
      ]}
    >
      <NativeHandCamera
        style={StyleSheet.absoluteFill}
        showVideo={!handFound}
        skeletonColor={SKELETON_COLORS[highlight]}
        trail={trail ? trail.flatMap((p) => [p.x, p.y]) : NO_TRAIL}
        onHand={(e) => receive(e.nativeEvent)}
        onStatus={(e) => {
          setStatus(e.nativeEvent.status);
          setMessage(e.nativeEvent.message);
        }}
        onStats={(e) => {
          onStats?.(e.nativeEvent);
          if (debug) setStats(e.nativeEvent);
        }}
      />

      {debug ? (
        <View style={styles.debugBadge} pointerEvents="none">
          <Text style={styles.debugText}>
            {[
              stats && `${Math.round(stats.fps)} fps · ${Math.round(stats.trackingMs)} ms · heat ${stats.thermal}`,
              `${blocked} requests refused`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
      ) : null}

      {statusText ? (
        <View
          style={[
            styles.statusOverlay,
            compact && styles.statusOverlayCompact,
            // A game draws its own status at the bottom: keep clear of it.
            children != null && styles.statusOverlayTop,
            children != null && (debug || status === 'unavailable') && styles.statusOverlayBelowBadge,
          ]}
          pointerEvents="box-none"
        >
          <Text
            style={[styles.statusText, compact && styles.statusTextCompact]}
            accessibilityLiveRegion="polite"
          >
            {statusText}
          </Text>
          {status === 'denied' ? (
            <Tappable
              accessibilityRole="button"
              onPress={() => void Linking.openSettings()}
              style={styles.button}
            >
              <Text style={styles.buttonText}>{copy.camera.ios.openSettings}</Text>
            </Tappable>
          ) : null}
        </View>
      ) : null}

      {__DEV__ && status === 'unavailable' ? (
        <SimulatedSigns onHand={(hand) => onHandRef.current?.(hand, null)} />
      ) : null}

      {children ? (
        <View style={styles.overlay} pointerEvents="box-none">
          {children}
        </View>
      ) : null}
    </View>
  );
}

const NO_TRAIL: number[] = [];

/** Debug builds without a camera (the simulator): tap a letter to sign it, like holding a key on the web. */
function SimulatedSigns({ onHand }: { onHand: (hand: HandLandmarks | null) => void }) {
  const [letter, setLetter] = useState<SignLetter | null>(null);
  const onHandRef = useRef(onHand);
  onHandRef.current = onHand;

  useEffect(() => {
    if (!letter) return;
    const started = performance.now();
    let frame = 0;
    const id = setInterval(() => {
      const elapsed = performance.now() - started;
      frame += 1;
      if (elapsed > SIMULATED_HOLD_MS + SIMULATED_LOST_MS) setLetter(null);
      else if (elapsed > SIMULATED_HOLD_MS) onHandRef.current(null);
      else {
        const noise = { jitter: 0.003, seed: frame };
        onHandRef.current(
          isMotionLetter(letter) ? makeMotionHand(letter, elapsed, noise) : asCameraSees(makeHand(letter, noise)),
        );
      }
    }, 33);
    return () => clearInterval(id);
  }, [letter]);

  return (
    <ScrollView horizontal style={styles.simulated} keyboardShouldPersistTaps="always">
      {SIGN_LETTERS.map((l) => (
        <Tappable
          key={l}
          accessibilityRole="button"
          accessibilityLabel={`Simulate ${l}`}
          onPress={() => setLetter(l)}
          style={[styles.simulatedKey, l === letter && styles.simulatedKeyOn]}
        >
          <Text style={styles.simulatedText}>{l}</Text>
        </Tappable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    aspectRatio: 4 / 3,
    alignSelf: 'center',
    borderRadius: radius.xl,
    borderWidth: 3,
    overflow: 'hidden',
    backgroundColor: colors.night,
  },
  alignTop: { alignSelf: 'flex-start' },
  statusOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.lg,
    gap: space.sm,
  },
  statusOverlayCompact: { padding: 6, gap: 4 },
  statusOverlayTop: { justifyContent: 'flex-start' },
  statusOverlayBelowBadge: { paddingTop: 84 },
  statusText: {
    color: colors.onDark,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    textAlign: 'center',
    backgroundColor: colors.glass,
    borderRadius: radius.pill,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statusTextCompact: {
    fontSize: fontSize.micro,
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
  },
  button: {
    minHeight: layout.hit,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.yellow,
  },
  buttonText: { color: colors.ink, fontSize: fontSize.sm, fontWeight: fontWeight.black },
  overlay: StyleSheet.absoluteFill,
  debugBadge: {
    position: 'absolute',
    top: 52,
    left: 8,
    backgroundColor: colors.glass,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  debugText: { color: colors.onDark, fontSize: fontSize.xs, fontVariant: ['tabular-nums'] },
  simulated: { position: 'absolute', top: 4, left: 4, right: 4, maxHeight: 40 },
  simulatedKey: {
    width: 32,
    height: 36,
    marginRight: 4,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  simulatedKeyOn: { backgroundColor: colors.good },
  simulatedText: { fontWeight: fontWeight.bold, color: colors.ink },
});
