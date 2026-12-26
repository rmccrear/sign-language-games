import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../src/ui/Button';
import { cardStyle, colors, fontSize, fontWeight, layout, space } from '../src/ui/theme';

/** Fallback screen for unknown routes. */
export default function NotFound() {
  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <Text style={styles.emoji} aria-hidden>
          🤷
        </Text>
        <Text style={styles.title} role="heading" aria-level={1}>
          We can’t find that page
        </Text>
        <Text style={styles.text}>The link may be old or mistyped.</Text>
        <Link href="/" replace asChild>
          <Button accessibilityRole="link" label="See all the games" style={styles.button} />
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    padding: layout.pagePad,
  },
  card: {
    ...cardStyle,
    alignItems: 'center',
    gap: space.sm,
    maxWidth: layout.column,
    padding: space.xxl,
    width: '100%',
  },
  emoji: { fontSize: 48 },
  title: { color: colors.ink, fontSize: fontSize.h2, fontWeight: fontWeight.black, textAlign: 'center' },
  text: { color: colors.inkSoft, fontSize: fontSize.md, fontWeight: fontWeight.medium, textAlign: 'center' },
  button: { alignSelf: 'stretch', marginTop: space.sm },
});
