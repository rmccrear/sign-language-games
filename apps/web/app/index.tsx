import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export default function Home() {
  return (
    <View style={styles.container}>
      <Text style={styles.emoji}>👋 ✋ 🤟</Text>
      <Text style={styles.title}>Sign Language Games</Text>
      <Text style={styles.subtitle}>Learn, practice, and play with ASL fingerspelling!</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📘 Sign Cards</Text>
        <View style={styles.row}>
          {LETTERS.map((letter) => (
            <Link
              key={letter}
              href={`/learn/${letter}`}
              style={[styles.letterButton, styles.button]}
            >
              <Text style={styles.letterButtonText}>{letter}</Text>
            </Link>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🎯 Hold It! (Practice)</Text>
        <View style={styles.row}>
          {LETTERS.slice(0, 1).map((letter) => (
            <Link
              key={letter}
              href={`/practice/${letter}`}
              style={[styles.practiceButton, styles.button]}
            >
              <Text style={styles.buttonText}>Practice letter {letter} 🏆</Text>
            </Link>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🗺️ Sign Quest</Text>
        <Link href="/story" style={[styles.storyButton, styles.button]}>
          <Text style={styles.buttonText}>Start the adventure →</Text>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9EC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  emoji: { fontSize: 40 },
  title: { fontSize: 32, fontWeight: '900', color: '#4A3B2A', textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#7A6A55', textAlign: 'center', marginBottom: 16 },
  section: { width: '100%', maxWidth: 480, marginTop: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#4A3B2A', marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  button: {
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  letterButton: { backgroundColor: '#FFD166', width: 64, alignItems: 'center' },
  letterButtonText: { fontSize: 26, fontWeight: '900', color: '#4A3B2A' },
  practiceButton: { backgroundColor: '#EF476F', flexGrow: 1, alignItems: 'center' },
  storyButton: { backgroundColor: '#06D6A0', alignItems: 'center' },
  buttonText: { fontSize: 17, fontWeight: '800', color: '#FFFFFF' },
});
