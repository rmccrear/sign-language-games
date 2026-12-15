import { StyleSheet, Text, View } from 'react-native';
import {
  MATCH_THRESHOLD,
  RELEASE_THRESHOLD,
  type HoldState,
  type LetterScore,
} from '@sign-language-games/shared';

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
  if (score >= MATCH_THRESHOLD) return '#2EC4B6';
  if (score >= RELEASE_THRESHOLD) return '#FFD166';
  return '#FF6B6B';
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
    backgroundColor: '#0F172A',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 4,
  },
  caption: {
    fontFamily: 'monospace',
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  letter: {
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '900',
    color: '#E2E8F0',
    width: 12,
  },
  bar: {
    width: BAR_WIDTH,
    height: 10,
    borderRadius: 4,
    backgroundColor: '#1E293B',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  releaseMarker: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: RELEASE_LEFT,
    width: 2,
    backgroundColor: '#FFD166',
  },
  matchMarker: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: MATCH_LEFT,
    width: 2,
    backgroundColor: '#FFFFFF',
  },
  value: {
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '700',
    color: '#CBD5E1',
    width: 32,
    textAlign: 'right',
  },
  meta: {
    fontFamily: 'monospace',
    fontSize: 11,
    fontWeight: '700',
    color: '#CBD5E1',
  },
});

export default DebugOverlay;
