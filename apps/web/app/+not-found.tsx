import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

/** Fallback screen for unknown routes. */
export default function NotFound() {
  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <Text style={styles.emoji}>🤷</Text>
        <Text style={styles.title}>We can’t find that page</Text>
        <Text style={styles.text}>The link may be old or mistyped.</Text>
        <Link href="/" replace asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="See all the games"
            style={StyleSheet.flatten([styles.button])}
          >
            <Text style={styles.buttonText}>See all the games</Text>
          </Pressable>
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
    backgroundColor: '#FFF9EC',
    padding: 24,
  },
  card: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    gap: 10,
    maxWidth: 440,
    padding: 28,
    width: '100%',
  },
  emoji: { fontSize: 48 },
  title: { color: '#2B2D42', fontSize: 22, fontWeight: '900', textAlign: 'center' },
  text: { color: '#7A6A55', fontSize: 15, fontWeight: '700', textAlign: 'center' },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3A86FF',
    borderRadius: 20,
    marginTop: 8,
    minHeight: 56,
    paddingHorizontal: 24,
  },
  buttonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
});
