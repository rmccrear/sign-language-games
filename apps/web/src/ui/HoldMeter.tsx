import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, fontWeight, radius, space } from './theme';

export type HoldMeterProps = {
  /** 0 to 100. */
  percent: number;
  barColor: string;
  status: string;
  /** Seconds left on the attempt clock, or null while it is not running. */
  secondsLeft: number | null;
};

/**
 * The strip at the bottom of the camera in Hold It! and From Memory: the hold
 * bar, what to do now, and the attempt clock. The clock's line is always
 * there, so the bar does not jump when the clock starts.
 */
export function HoldMeter({ percent, barColor, status, secondsLeft }: HoldMeterProps) {
  const low = secondsLeft !== null && secondsLeft <= 3;
  return (
    <View style={styles.overlay} pointerEvents="none">
      <View
        style={styles.track}
        role="progressbar"
        aria-label="Hold progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
      >
        <View style={[styles.fill, { width: `${percent}%` as `${number}%`, backgroundColor: barColor }]} />
      </View>
      <Text style={styles.status} accessibilityLiveRegion="polite">
        {status}
      </Text>
      <Text style={[styles.timer, low && styles.timerLow]}>
        {secondsLeft === null ? ' ' : `⏱ ${Math.ceil(secondsLeft)}s`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
    paddingBottom: space.sm,
    gap: space.sm,
  },
  track: {
    height: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.trackOnDark,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.pill },
  status: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.black,
    color: colors.onDark,
    textAlign: 'center',
  },
  timer: {
    fontSize: fontSize.md,
    lineHeight: 20,
    fontWeight: fontWeight.bold,
    color: colors.onDark,
    textAlign: 'center',
  },
  timerLow: { color: colors.coralOnDark },
});

export default HoldMeter;
