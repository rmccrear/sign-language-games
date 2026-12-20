import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FeedbackButton } from '../feedback/FeedbackWidget';

/** Right side of the header: feedback button plus an optional Home link. */
export function HeaderActions({ home }: { home: boolean }) {
  return (
    <View style={styles.row}>
      <FeedbackButton />
      {home ? (
        <Link href="/" dismissTo asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Home: all games"
            style={StyleSheet.flatten([styles.home])}
          >
            <Text style={styles.homeText}>🏠 Home</Text>
          </Pressable>
        </Link>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingRight: 8,
  },
  home: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
  },
  homeText: { color: '#2B2D42', fontSize: 15, fontWeight: '900' },
});
