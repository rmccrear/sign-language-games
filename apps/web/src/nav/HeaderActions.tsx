import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { FeedbackButton } from '../feedback/FeedbackWidget';
import { Tappable } from '../ui/Tappable';
import { colors, fontSize, fontWeight, layout, radius, space } from '../ui/theme';

/** Right side of the header: feedback button plus an optional Home link. */
export function HeaderActions({ home }: { home: boolean }) {
  return (
    <View style={styles.row}>
      <FeedbackButton />
      {home ? (
        <Link href="/" dismissTo asChild>
          <Tappable accessibilityRole="link" accessibilityLabel="Home: all games" style={styles.home}>
            <Text style={styles.homeText}>🏠 Home</Text>
          </Tappable>
        </Link>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingRight: space.sm,
  },
  home: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: layout.hit,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  homeText: { color: colors.ink, fontSize: fontSize.md, fontWeight: fontWeight.black },
});
