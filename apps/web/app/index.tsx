import { Link } from 'expo-router';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  LETTER_PACKS,
  MASTERY_HITS,
  REVIEW_SESSION_SIZE,
  isPackUnlocked,
  lessonsInPack,
  reviewSummary,
  signPhase,
  type Mastery,
} from '@sign-language-games/shared';
import { todayLocal, useProgress } from '../src/progress/ProgressProvider';
import { SIGN_IMAGES, fitSign } from '../src/lib/signImages';

const MASTERY_BADGE: Record<Mastery, { label: string; color: string }> = {
  new: { label: 'new', color: '#B0A99F' },
  seen: { label: 'seen', color: '#3A86FF' },
  practiced: { label: 'practiced', color: '#FF6B6B' },
  fluent: { label: 'fluent', color: '#2EC4B6' },
};

export default function Home() {
  const { progress, level } = useProgress();
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width - 48, 480);
  const tileWidth = Math.floor((contentWidth - 3 * 10) / 4);
  const levelSpan = level.intoLevel + level.forNext;
  const levelPct = levelSpan > 0 ? Math.round((level.intoLevel / levelSpan) * 100) : 0;
  const summary = reviewSummary(progress, todayLocal());
  const dueCount = summary.dueCount;
  const scheduled = summary.scheduled;
  const readyCount = Math.min(dueCount, REVIEW_SESSION_SIZE);

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <Text style={styles.emoji}>👋 ✋ 🤟</Text>
      <Text style={[styles.title, { fontSize: width < 480 ? 28 : 32 }]}>
        Sign Language Games
      </Text>
      <Text style={styles.tagline}>Your hands are the controller</Text>

      {/* Stats bar */}
      <View style={styles.statsBar}>
        <View style={styles.levelBlock}>
          <Text style={styles.levelLabel}>⭐ Level {level.level}</Text>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${levelPct}%` }]} />
          </View>
          <Text style={styles.barCaption}>{level.forNext} XP to level {level.level + 1}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>{progress.xp}</Text>
          <Text style={styles.statLabel}>XP</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>🔥 {progress.streak}</Text>
          <Text style={styles.statLabel}>streak days</Text>
        </View>
      </View>

      {/* From Memory */}
      <View style={styles.section}>
        {dueCount > 0 ? (
          <Link href="/review" asChild>
            <Pressable
              style={StyleSheet.flatten([styles.card, styles.modeCard, styles.memoryDue])}
              accessibilityRole="link"
            >
              <View style={styles.modeText}>
                <Text style={[styles.modeTitle, styles.memoryTextLight]}>🧠 From Memory</Text>
                <Text style={[styles.modeDesc, styles.memoryTextLight]}>
                  {`${readyCount} sign${readyCount === 1 ? '' : 's'} ready`}
                </Text>
              </View>
              <Text style={[styles.modeArrow, styles.memoryTextLight]}>→</Text>
            </Pressable>
          </Link>
        ) : (
          <View style={StyleSheet.flatten([styles.card, styles.modeCard])}>
            <View style={styles.modeText}>
              <Text style={styles.modeTitle}>🧠 From Memory</Text>
              {scheduled > 0 ? (
                <>
                  <Text style={styles.modeDesc}>
                    {summary.nextInDays === 1
                      ? 'All caught up. Next round tomorrow.'
                      : `All caught up. Next round in ${summary.nextInDays ?? 1} days.`}
                  </Text>
                  <Link href="/review" style={styles.memoryLink}>
                    Play a free round
                  </Link>
                </>
              ) : (
                <Text style={styles.modeDesc}>Learn your first signs to open this.</Text>
              )}
            </View>
          </View>
        )}
      </View>

      {/* Sign Deck */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🗂️ Sign Deck</Text>
        {LETTER_PACKS.map((packLetters, i) => {
          const lessons = lessonsInPack(i);
          const unlocked = isPackUnlocked(progress, i);
          const practiced = packLetters.filter(
            (letter) => signPhase(progress.deck[letter]) === 2,
          ).length;
          const recalled = packLetters.filter(
            (letter) => progress.deck[letter].box >= 2,
          ).length;
          const prevPack = i > 0 ? LETTER_PACKS[i - 1] : undefined;
          const isNewPack =
            unlocked &&
            i > 0 &&
            packLetters.every((letter) => progress.deck[letter].hits <= 0);

          return (
            <View key={i} style={styles.pack}>
              <View style={styles.packHeader}>
                <View style={styles.packTitleRow}>
                  <Text style={styles.packTitle}>Pack {i + 1}</Text>
                  {isNewPack ? (
                    <View style={styles.newPill}>
                      <Text style={styles.newPillText}>🎉 New!</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.packProgress}>
                  {`Guided ${practiced}/${packLetters.length} · From memory ${recalled}/${packLetters.length}`}
                </Text>
              </View>

              <View style={styles.row}>
                {lessons.map((lesson) => {
                  const record = progress.deck[lesson.letter];
                  const badge = MASTERY_BADGE[record.mastery];
                  const imageSize = fitSign(lesson.letter, tileWidth - 14, 52);
                  if (!unlocked) {
                    return (
                      <View
                        key={lesson.letter}
                        style={[styles.tile, styles.tileLocked, { width: tileWidth }]}
                      >
                        <Image
                          source={SIGN_IMAGES[lesson.letter]}
                          style={imageSize}
                          resizeMode="contain"
                          accessibilityLabel={`${lesson.letter} handshape ${lesson.emoji}`}
                        />
                        <Text style={styles.tileLetter}>{lesson.letter}</Text>
                        <View style={[styles.badge, styles.lockedBadge]}>
                          <Text style={styles.badgeText}>🔒</Text>
                        </View>
                      </View>
                    );
                  }
                  return (
                    <Link key={lesson.letter} href={`/learn/${lesson.letter}`} asChild>
                      <Pressable
                        style={StyleSheet.flatten([styles.tile, { width: tileWidth }])}
                        accessibilityRole="link"
                      >
                        <Image
                          source={SIGN_IMAGES[lesson.letter]}
                          style={imageSize}
                          resizeMode="contain"
                          accessibilityLabel={`${lesson.letter} handshape ${lesson.emoji}`}
                        />
                        <Text style={styles.tileLetter}>{lesson.letter}</Text>
                        <View style={[styles.badge, { backgroundColor: badge.color }]}>
                          <Text style={styles.badgeText}>{badge.label}</Text>
                        </View>
                      </Pressable>
                    </Link>
                  );
                })}
              </View>

              {!unlocked && prevPack ? (
                <Text style={styles.lockCaption}>
                  Unlocks after {MASTERY_HITS.practiced} exact signs of each: {prevPack.join(', ')}.
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Game modes */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🎮 Choose a game</Text>
        <Link href="/learn/A" asChild>
          <Pressable style={StyleSheet.flatten([styles.card, styles.modeCard])} accessibilityRole="link">
            <Text style={styles.modeEmoji}>📘</Text>
            <View style={styles.modeText}>
              <Text style={styles.modeTitle}>Sign Cards</Text>
              <Text style={styles.modeDesc}>Watch &amp; learn each handshape</Text>
            </View>
            <Text style={styles.modeArrow}>→</Text>
          </Pressable>
        </Link>
        <Link href="/practice/A" asChild>
          <Pressable style={StyleSheet.flatten([styles.card, styles.modeCard])} accessibilityRole="link">
            <Text style={styles.modeEmoji}>🎯</Text>
            <View style={styles.modeText}>
              <Text style={styles.modeTitle}>Hold It!</Text>
              <Text style={styles.modeDesc}>Sign on webcam to score</Text>
            </View>
            <Text style={styles.modeArrow}>→</Text>
          </Pressable>
        </Link>
        <Link href="/story" asChild>
          <Pressable style={StyleSheet.flatten([styles.card, styles.modeCard])} accessibilityRole="link">
            <Text style={styles.modeEmoji}>🗺️</Text>
            <View style={styles.modeText}>
              <Text style={styles.modeTitle}>Sign Stories</Text>
              <Text style={styles.modeDesc}>Sign to choose your path</Text>
            </View>
            <Text style={styles.modeArrow}>→</Text>
          </Pressable>
        </Link>
        <Link href="/chatty" asChild>
          <Pressable style={StyleSheet.flatten([styles.card, styles.modeCard])} accessibilityRole="link">
            <Text style={styles.modeEmoji}>💬</Text>
            <View style={styles.modeText}>
              <Text style={styles.modeTitle}>Chatty Stories</Text>
              <Text style={styles.modeDesc}>Wander a world written as you go</Text>
            </View>
            <Text style={styles.modeArrow}>→</Text>
          </Pressable>
        </Link>
        <Link href="/story?mode=spelling" asChild>
          <Pressable style={StyleSheet.flatten([styles.card, styles.modeCard])} accessibilityRole="link">
            <Text style={styles.modeEmoji}>🔤</Text>
            <View style={styles.modeText}>
              <Text style={styles.modeTitle}>Spelling Stories</Text>
              <Text style={styles.modeDesc}>Advanced: spell a word to choose</Text>
            </View>
            <Text style={styles.modeArrow}>→</Text>
          </Pressable>
        </Link>
      </View>

      <Text style={styles.endings}>🏁 Endings collected: {progress.endings.length}</Text>

      <Link href="/contribute" style={styles.helpLink}>
        🤝 Help improve Sign Language Games!
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  helpLink: {
    marginTop: 18,
    fontSize: 14,
    fontWeight: '700',
    color: '#3A86FF',
    textDecorationLine: 'underline',
  },
  scroll: { backgroundColor: '#FFF9EC', flex: 1 },
  container: {
    alignItems: 'center',
    padding: 24,
    paddingBottom: 48,
    gap: 6,
  },
  emoji: { fontSize: 40, marginBottom: 4 },
  title: { fontWeight: '900', color: '#2B2D42', textAlign: 'center' },
  tagline: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FF6B6B',
    textAlign: 'center',
    marginBottom: 16,
  },

  /* Stats bar */
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  levelBlock: { flex: 1, paddingRight: 8 },
  levelLabel: { fontSize: 16, fontWeight: '900', color: '#2B2D42', marginBottom: 6 },
  barTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFE8A3',
    overflow: 'hidden',
  },
  barFill: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2EC4B6',
  },
  barCaption: { fontSize: 12, color: '#7A6A55', marginTop: 6 },
  statDivider: { width: 1, alignSelf: 'stretch', backgroundColor: '#F0E6D2', marginHorizontal: 12 },
  stat: { alignItems: 'center', minWidth: 64 },
  statValue: { fontSize: 20, fontWeight: '900', color: '#2B2D42' },
  statLabel: { fontSize: 12, color: '#7A6A55', marginTop: 2 },

  section: { width: '100%', maxWidth: 480, marginTop: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#2B2D42', marginBottom: 10 },

  /* Sign Deck packs */
  pack: { marginBottom: 18 },
  packHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  packTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  packTitle: { fontSize: 16, fontWeight: '900', color: '#2B2D42' },
  packProgress: {
    fontSize: 13,
    fontWeight: '800',
    color: '#7A6A55',
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: 8,
  },
  newPill: {
    backgroundColor: '#DFF5F2',
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 10,
  },
  newPillText: { fontSize: 12, fontWeight: '900', color: '#2EC4B6' },
  lockCaption: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7A6A55',
    marginTop: 8,
  },

  /* Sign Deck tiles */
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  tileLocked: { opacity: 0.45 },
  tileLetter: { fontSize: 20, fontWeight: '900', color: '#2B2D42', marginTop: 6 },
  badge: {
    marginTop: 8,
    borderRadius: 10,
    paddingVertical: 3,
    paddingHorizontal: 6,
  },
  lockedBadge: { backgroundColor: '#B0A99F' },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },

  /* Mode cards */
  card: {
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 18,
  },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginTop: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  memoryDue: { backgroundColor: '#2EC4B6' },
  memoryTextLight: { color: '#FFFFFF' },
  memoryLink: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '700',
    color: '#3A86FF',
    textDecorationLine: 'underline',
  },
  modeEmoji: { fontSize: 32, marginRight: 14 },
  modeText: { flex: 1 },
  modeTitle: { fontSize: 20, fontWeight: '900', color: '#2B2D42' },
  modeDesc: { fontSize: 14, color: '#7A6A55', marginTop: 2 },
  modeArrow: { fontSize: 24, fontWeight: '900', color: '#FF6B6B' },

  endings: {
    marginTop: 24,
    fontSize: 15,
    fontWeight: '800',
    color: '#7A6A55',
  },
});
