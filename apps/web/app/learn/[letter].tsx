import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LESSONS, getLesson } from '@sign-language-games/shared';
import { useProgress } from '../../src/progress/ProgressProvider';
import XpToast from '../../src/progress/XpToast';
import { SIGN_IMAGES, fitSign } from '../../src/lib/signImages';
import { PageScroll } from '../../src/nav/PageScroll';

const HERO_IMAGE_HEIGHT = 220;

export default function LearnLetter() {
  const { letter } = useLocalSearchParams<{ letter: string }>();
  const upper = (letter ?? '').toUpperCase();
  const lesson = getLesson(upper);
  const { dispatch } = useProgress();
  const { width, height } = useWindowDimensions();
  const narrow = width < 480;
  const viewedRef = useRef<string | null>(null);
  const [toast, setToast] = useState<{ amount: number; visible: boolean }>({
    amount: 0,
    visible: false,
  });

  // Dispatch 'lesson-viewed' once per letter and toast the gained XP.
  useEffect(() => {
    if (!lesson) return;
    if (viewedRef.current === lesson.letter) return;
    viewedRef.current = lesson.letter;
    const { xpGained } = dispatch({ type: 'lesson-viewed', letter: lesson.letter });
    if (xpGained > 0) {
      setToast({ amount: xpGained, visible: true });
      const timer = setTimeout(() => {
        setToast((s) => ({ ...s, visible: false }));
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [lesson, dispatch]);

  if (!lesson) {
    return (
      <View style={styles.container}>
        <XpToast amount={toast.amount} visible={toast.visible} />
        <PageScroll contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.missingEmoji}>🤷</Text>
            <Text style={styles.missingTitle}>No card for “{upper || '?'}” yet</Text>
            <Text style={styles.missingText}>
              That letter is not in the deck right now. Try one of these:
            </Text>
            <View style={styles.row}>
              {LESSONS.map((l) => (
                <Link key={l.letter} href={`/learn/${l.letter}`} asChild>
                  <Pressable style={styles.miniLink} accessibilityRole="link">
                    <Text style={styles.miniLinkText}>{l.letter}</Text>
                  </Pressable>
                </Link>
              ))}
            </View>
          </View>
        </PageScroll>
      </View>
    );
  }

  const idx = LESSONS.findIndex((l) => l.letter === lesson.letter);
  const prev = idx > 0 ? LESSONS[idx - 1] : null;
  const next = idx >= 0 && idx < LESSONS.length - 1 ? LESSONS[idx + 1] : null;

  const heroMaxHeight = Math.max(
    120,
    Math.min(HERO_IMAGE_HEIGHT, Math.round(height * 0.24)),
  );
  const heroImageSize = narrow
    ? fitSign(lesson.letter, width - 150, heroMaxHeight)
    : fitSign(lesson.letter, 220, heroMaxHeight);

  return (
    <View style={styles.container}>
      <XpToast amount={toast.amount} visible={toast.visible} />
      <PageScroll contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.hero}>
            <Image
              source={SIGN_IMAGES[lesson.letter]}
              style={heroImageSize}
              resizeMode="contain"
              accessibilityLabel={`${lesson.letter} handshape ${lesson.emoji}`}
            />
            <Text style={styles.bigLetter}>{lesson.letter}</Text>
          </View>
          <Text style={styles.heroCaption}>Handshape from the ASL chart</Text>
          <Text style={styles.description}>{lesson.description}</Text>

          <View style={styles.tipBox}>
            <Text style={styles.tipLabel}>✋ Signing tip</Text>
            <Text style={styles.tipText}>{lesson.tip}</Text>
          </View>

          <View style={styles.mistakeBox}>
            <Text style={styles.mistakeLabel}>⚠️ Common mistake</Text>
            <Text style={styles.mistakeText}>{lesson.mistake}</Text>
          </View>
        </View>
      </PageScroll>

      <View style={styles.footerBar}>
        <View style={styles.footerRow}>
          {prev ? (
            <Link href={`/learn/${prev.letter}`} asChild replace>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`Previous sign: ${prev.letter}`}
                style={StyleSheet.flatten([styles.footButton, styles.footSide])}
              >
                <Text style={styles.footSideText}>← {prev.letter}</Text>
              </Pressable>
            </Link>
          ) : (
            <View style={StyleSheet.flatten([styles.footButton, styles.footSide, styles.footDisabled])}>
              <Text style={StyleSheet.flatten([styles.footSideText, styles.footDisabledText])}>
                ←
              </Text>
            </View>
          )}

          <Link href={`/practice/${lesson.letter}`} asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Practice ${lesson.letter} on webcam`}
              style={StyleSheet.flatten([styles.footButton, styles.footPractice])}
            >
              <Text style={styles.footPracticeText}>🎯 Practice {lesson.letter}</Text>
            </Pressable>
          </Link>

          {next ? (
            <Link href={`/learn/${next.letter}`} asChild replace>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`Next sign: ${next.letter}`}
                style={StyleSheet.flatten([styles.footButton, styles.footSide])}
              >
                <Text style={styles.footSideText}>{next.letter} →</Text>
              </Pressable>
            </Link>
          ) : (
            <View style={StyleSheet.flatten([styles.footButton, styles.footSide, styles.footDisabled])}>
              <Text style={StyleSheet.flatten([styles.footSideText, styles.footDisabledText])}>
                →
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9EC',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 22,
    width: '100%',
    maxWidth: 440,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroCaption: {
    fontSize: 13,
    fontWeight: '700',
    color: '#8A7A66',
    marginTop: 6,
  },
  bigLetter: { fontSize: 88, fontWeight: '900', color: '#FF6B6B', lineHeight: 104 },
  description: {
    fontSize: 17,
    fontWeight: '700',
    color: '#2B2D42',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 24,
  },
  tipBox: {
    alignSelf: 'stretch',
    backgroundColor: '#DFF5F2',
    borderRadius: 16,
    padding: 16,
    marginTop: 18,
  },
  tipLabel: { fontSize: 14, fontWeight: '900', color: '#17746C', marginBottom: 4 },
  tipText: { fontSize: 16, color: '#2B2D42', lineHeight: 22 },
  mistakeBox: {
    alignSelf: 'stretch',
    backgroundColor: '#FFE3E3',
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
  },
  mistakeLabel: { fontSize: 14, fontWeight: '900', color: '#B83232', marginBottom: 4 },
  mistakeText: { fontSize: 16, color: '#2B2D42', lineHeight: 22 },

  footerBar: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 2,
    borderColor: '#F0E6D2',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 10,
    maxWidth: 480,
    width: '100%',
    alignItems: 'center',
    alignSelf: 'center',
  },
  footButton: {
    minHeight: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footSide: {
    width: 64,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FFE8A3',
  },
  footSideText: { fontSize: 17, fontWeight: '900', color: '#2B2D42', textAlign: 'center' },
  footDisabled: { opacity: 0.5 },
  footDisabledText: { color: '#B0A99F' },
  footPractice: {
    flex: 1,
    backgroundColor: '#2EC4B6',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  footPracticeText: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },

  missingEmoji: { fontSize: 64 },
  missingTitle: { fontSize: 22, fontWeight: '900', color: '#2B2D42', marginTop: 8 },
  missingText: {
    fontSize: 15,
    color: '#7A6A55',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  miniLink: {
    backgroundColor: '#FFE8A3',
    borderRadius: 14,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniLinkText: { fontSize: 20, fontWeight: '900', color: '#2B2D42' },
});
