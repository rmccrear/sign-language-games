import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LESSONS, getLesson } from '@sign-language-games/shared';
import { useProgress } from '../../src/progress/ProgressProvider';
import XpToast from '../../src/progress/XpToast';
import { SIGN_IMAGES, fitSign } from '../../src/lib/signImages';
import { PageScroll } from '../../src/nav/PageScroll';
import { Button } from '../../src/ui/Button';
import { Tappable } from '../../src/ui/Tappable';
import {
  cardStyle,
  colors,
  fontSize,
  fontWeight,
  layout,
  lineHeight,
  radius,
  space,
} from '../../src/ui/theme';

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
            <Text style={styles.missingEmoji} aria-hidden>
              🤷
            </Text>
            <Text style={styles.missingTitle} role="heading" aria-level={1}>
              No card for “{upper || '?'}” yet
            </Text>
            <Text style={styles.missingText}>
              That letter is not in the deck right now. Try one of these:
            </Text>
            <View style={styles.row}>
              {LESSONS.map((l) => (
                <Link key={l.letter} href={`/learn/${l.letter}`} asChild>
                  <Tappable
                    style={styles.miniLink}
                    accessibilityRole="link"
                    accessibilityLabel={`Sign card ${l.letter}`}
                  >
                    <Text style={styles.miniLinkText}>{l.letter}</Text>
                  </Tappable>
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
            <Text style={styles.bigLetter} role="heading" aria-level={1} aria-label={`Letter ${lesson.letter}`}>
              {lesson.letter}
            </Text>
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

      <View style={styles.footerBar} role="navigation" aria-label="Sign cards">
        <View style={styles.footerRow}>
          {prev ? (
            <Link href={`/learn/${prev.letter}`} asChild replace>
              <Button
                variant="secondary"
                accessibilityRole="link"
                accessibilityLabel={`Previous sign: ${prev.letter}`}
                label={`← ${prev.letter}`}
                style={styles.footSide}
              />
            </Link>
          ) : (
            <View style={[styles.footSide, styles.footEnd]} aria-hidden>
              <Text style={styles.footEndText}>←</Text>
            </View>
          )}

          <Link href={`/practice/${lesson.letter}`} asChild>
            <Button
              accessibilityRole="link"
              accessibilityLabel={`Practice ${lesson.letter} on webcam`}
              label={`🎯 Practice ${lesson.letter}`}
              style={styles.footPractice}
            />
          </Link>

          {next ? (
            <Link href={`/learn/${next.letter}`} asChild replace>
              <Button
                variant="secondary"
                accessibilityRole="link"
                accessibilityLabel={`Next sign: ${next.letter}`}
                label={`${next.letter} →`}
                style={styles.footSide}
              />
            </Link>
          ) : (
            <View style={[styles.footSide, styles.footEnd]} aria-hidden>
              <Text style={styles.footEndText}>→</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const noteBox = {
  alignSelf: 'stretch',
  borderRadius: radius.lg,
  padding: space.lg,
} as const;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: {
    padding: layout.pagePadNarrow,
    paddingBottom: space.xxxl,
    alignItems: 'center',
  },
  card: {
    ...cardStyle,
    paddingVertical: space.xl,
    paddingHorizontal: space.xl,
    width: '100%',
    maxWidth: layout.column,
    alignItems: 'center',
  },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  heroCaption: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    marginTop: space.sm,
  },
  bigLetter: {
    fontSize: fontSize.jumbo,
    fontWeight: fontWeight.black,
    color: colors.coralBold,
    lineHeight: 104,
  },
  description: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.medium,
    color: colors.ink,
    textAlign: 'center',
    marginTop: space.md,
    lineHeight: lineHeight.lg,
  },
  tipBox: { ...noteBox, backgroundColor: colors.tealTint, marginTop: space.xl },
  tipLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.black,
    color: colors.tealDeep,
    marginBottom: space.xs,
  },
  tipText: { fontSize: fontSize.md, color: colors.ink, lineHeight: lineHeight.md },
  mistakeBox: { ...noteBox, backgroundColor: colors.coralTint, marginTop: space.md },
  mistakeLabel: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.black,
    color: colors.coralDeep,
    marginBottom: space.xs,
  },
  mistakeText: { fontSize: fontSize.md, color: colors.ink, lineHeight: lineHeight.md },

  footerBar: {
    width: '100%',
    backgroundColor: colors.card,
    borderTopWidth: 2,
    borderColor: colors.line,
  },
  footerRow: {
    flexDirection: 'row',
    gap: space.sm,
    paddingVertical: space.sm,
    paddingHorizontal: layout.pagePadNarrow,
    maxWidth: layout.column + 2 * layout.pagePadNarrow,
    width: '100%',
    alignItems: 'center',
    alignSelf: 'center',
  },
  footSide: { width: 72, paddingHorizontal: space.xs },
  footPractice: { flex: 1 },
  /* The first and last card keep the arrow's place, so Practice never moves. */
  footEnd: {
    minHeight: layout.button,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footEndText: { fontSize: fontSize.lg, fontWeight: fontWeight.black, color: colors.disabled },

  missingEmoji: { fontSize: 64 },
  missingTitle: {
    fontSize: fontSize.h2,
    fontWeight: fontWeight.black,
    color: colors.ink,
    marginTop: space.sm,
    textAlign: 'center',
  },
  missingText: {
    fontSize: fontSize.md,
    color: colors.inkSoft,
    textAlign: 'center',
    marginTop: space.sm,
    marginBottom: space.lg,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space.sm,
  },
  miniLink: {
    backgroundColor: colors.yellowSoft,
    borderRadius: radius.md,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniLinkText: { fontSize: fontSize.xl, fontWeight: fontWeight.black, color: colors.ink },
});
