import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

export default function PracticeLetter() {
  const { letter } = useLocalSearchParams<{ letter: string }>();
  const upper = (letter ?? 'A').toUpperCase();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: true, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          void videoRef.current.play();
        }
      })
      .catch(() => {
        // Camera permission denied or unavailable; keep showing the message.
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Hold It! 🎯</Text>
      {Platform.OS === 'web' ? (
        <View style={styles.card}>
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          <video
            ref={videoRef}
            style={styles.video as any}
            muted
            playsInline
            autoPlay
          />
          <Text style={styles.letter}>{upper}</Text>
          <Text style={styles.message}>
            Watch yourself, make the sign for {upper}, and hold it steady! 🖐️
          </Text>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.letter}>{upper}</Text>
          <Text style={styles.message}>
            Camera practice is coming soon on mobile! 📱 For now, review the sign card.
          </Text>
        </View>
      )}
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
    padding: 24,
    width: '100%',
    maxWidth: 480,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  video: {
    width: 320,
    height: 240,
    borderRadius: 16,
    backgroundColor: '#2B2B2B',
    objectFit: 'cover' as const,
  },
  letter: { fontSize: 72, fontWeight: '900', color: '#EF476F', marginTop: 12 },
  message: {
    fontSize: 17,
    color: '#4A3B2A',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 24,
  },
});
