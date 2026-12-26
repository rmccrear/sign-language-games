import { StyleSheet, Text, View } from 'react-native';

import { colors, eyebrowStyle, fontSize, fontWeight, lineHeight, radius, space } from './theme';

/** The list of coaching hints under the camera. */
export function HintsCard({ hints }: { hints: readonly string[] }) {
  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <Text style={styles.title}>Hints</Text>
      {hints.map((hint, i) => (
        <Text key={`${i}-${hint}`} style={styles.item}>
          • {hint}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: space.lg,
    gap: space.xs,
    borderWidth: 2,
    borderColor: colors.yellowSoft,
  },
  title: { ...eyebrowStyle, color: colors.coralDeep },
  item: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    color: colors.ink,
    lineHeight: lineHeight.md,
  },
});

export default HintsCard;
