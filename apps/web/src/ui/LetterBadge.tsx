import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, fontWeight, radius } from './theme';

/** The big coral letter that says which sign to make. */
export function LetterBadge({ letter, small = false }: { letter: string; small?: boolean }) {
  return (
    <View style={[styles.badge, small && styles.badgeSmall]} accessibilityLabel={`Letter ${letter}`}>
      <Text style={[styles.text, small && styles.textSmall]} aria-hidden>
        {letter}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 96,
    height: 96,
    borderRadius: radius.xl,
    backgroundColor: colors.coralBold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeSmall: { width: 64, height: 64, borderRadius: radius.lg },
  text: { fontSize: fontSize.hero, fontWeight: fontWeight.black, color: colors.onDark },
  textSmall: { fontSize: 38 },
});

export default LetterBadge;
