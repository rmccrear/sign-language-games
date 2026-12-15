import { Link, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

const TIPS: Record<string, string> = {
  A: 'Make a fist with your palm facing forward, thumb resting on the side. Looks like a lowercase "a" without the hook!',
  B: 'Hold your hand flat and tall, fingers together, palm facing forward — like a flag at attention.',
  C: 'Curve your whole hand into a "C" shape, like you are gently holding a small cup.',
  D: 'Point your index finger up, and let the other fingers touch your thumb, forming a lowercase "d".',
};

export default function LearnLetter() {
  const { letter } = useLocalSearchParams<{ letter: string }>();
  const upper = (letter ?? 'A').toUpperCase();
  const tip = TIPS[upper] ?? 'Tip coming soon!';

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Sign Cards</Text>
      <View style={styles.card}>
        <Text style={styles.bigLetter}>{upper}</Text>
        <Text style={styles.tipLabel}>✋ Signing tip</Text>
        <Text style={styles.tip}>{tip}</Text>
      </View>
      <Link href={`/practice/${upper}`} style={styles.button}>
        <Text style={styles.buttonText}>Practice this sign 🏆</Text>
      </Link>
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
  },
  heading: { fontSize: 22, fontWeight: '900', color: '#4A3B2A', marginBottom: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingVertical: 32,
    paddingHorizontal: 24,
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  bigLetter: { fontSize: 128, fontWeight: '900', color: '#FFD166', lineHeight: 150 },
  tipLabel: { fontSize: 15, fontWeight: '800', color: '#EF476F', marginTop: 8 },
  tip: { fontSize: 17, color: '#4A3B2A', textAlign: 'center', marginTop: 6, lineHeight: 24 },
  button: {
    marginTop: 24,
    backgroundColor: '#06D6A0',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
});
