import { StyleSheet, Text, View } from 'react-native';
import {
  MATCH_THRESHOLD,
  RELEASE_THRESHOLD,
  type HoldState,
  type LetterScore,
} from '@sign-language-games/shared';

import { colors, fontSize, fontWeight, radius } from '../ui/theme';

export type DebugOverlayProps = {
  /** Smoothed per-letter scores, best first. */
  scores: LetterScore[];
  hold: HoldState;
  waitingForRelease?: boolean;
};

const BAR_WIDTH = 140;
const MATCH_LEFT = `${Math.round(MATCH_THRESHOLD * 100)}%` as `${number}%`;
const RELEASE_LEFT = `${Math.round(RELEASE_THRESHOLD * 100)}%` as `${number}%`;

function barColor(score: number): string {
  if (score >= MATCH_THRESHOLD) return colors.teal;
  if (score >= RELEASE_THRESHOLD) return colors.yellow;
  return colors.coral;
}

/**
 * Compact monospace diagnostics panel: smoothed score bars with match/release
 * markers, plus the current hold state.
 */
export function DebugOverlay({ scores, hold, waitingForRelease }: DebugOverlayProps) {
  const progress = Math.min(1, Math.max(0, hold.progress));
  const pct = Math.round(progress * 100);

  return (
    <View style={styles.panel}>
      <Text style={styles.caption}>
        {`scores  match ${MATCH_THRESHOLD.toFixed(2)}  release ${RELEASE_THRESHOLD.toFixed(2)}`}
      </Text>

      {scores.length === 0 ? (
        <Text style={styles.meta}>no hand yet</Text>
      ) : (
        scores.map((entry) => {
          const value = Math.min(1, Math.max(0, entry.score));
          const width = `${Math.round(value * 100)}%` as `${number}%`;
          return (
            <View key={entry.letter} style={styles.row}>
              <Text style={styles.letter}>{entry.letter}</Text>
              <View style={styles.bar}>
                <View
                  style={[styles.fill, { width, backgroundColor: barColor(value) }]}
                />
                <View style={styles.releaseMarker} pointerEvents="none" />
                <View style={styles.matchMarker} pointerEvents="none" />
              </View>
              <Text style={styles.value}>{entry.score.toFixed(2)}</Text>
            </View>
          );
        })
      )}

      <Text style={styles.meta}>
        {`hold ${hold.letter ?? '-'}  ${pct}%  waiting ${waitingForRelease ? 'yes' : 'no'}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    alignSelf: 'stretch',
    backgroundColor: colors.nightDeep,
    borderRadius: radius.md,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 4,
  },
  caption: {
    fontFamily: 'monospace',
    fontSize: fontSize.micro,
    fontWeight: fontWeight.medium,
    color: colors.nightLine,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  letter: {
    fontFamily: 'monospace',
    fontSize: fontSize.xs,
    fontWeight: fontWeight.black,
    color: colors.onDark,
    width: 12,
  },
  bar: {
    width: BAR_WIDTH,
    height: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.night,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: radius.sm,
  },
  releaseMarker: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: RELEASE_LEFT,
    width: 2,
    backgroundColor: colors.yellow,
  },
  matchMarker: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: MATCH_LEFT,
    width: 2,
    backgroundColor: colors.onDark,
  },
  value: {
    fontFamily: 'monospace',
    fontSize: fontSize.micro,
    fontWeight: fontWeight.medium,
    color: colors.onDarkSoft,
    width: 32,
    textAlign: 'right',
  },
  meta: {
    fontFamily: 'monospace',
    fontSize: fontSize.micro,
    fontWeight: fontWeight.medium,
    color: colors.onDarkSoft,
  },
});

export default DebugOverlay;
