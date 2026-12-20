import { Link, type Href } from 'expo-router';
import {
  Image,
  Pressable,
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
import { PageScroll } from '../src/nav/PageScroll';

const MASTERY_BADGE: Record<Mastery, { label: string; color: string }> = {
  new: { label: 'new', color: '#B0A99F' },
  seen: { label: 'seen', color: '#3A86FF' },
  practiced: { label: 'practiced', color: '#FF6B6B' },
  fluent: { label: 'fluent', color: '#2EC4B6' },
};

type Game = { href: Href; emoji: string; title: string; desc: string };

const GAMES: Game[] = [
  { href: '/learn/A', emoji: '📘', title: 'Sign Cards', desc: 'Learn each handshape' },
  { href: '/practice/A', emoji: '🎯', title: 'Hold It!', desc: 'Sign on webcam to score' },
  { href: '/story', emoji: '🗺️', title: 'Sign Stories', desc: 'Sign to choose your path' },
  {
    href: '/story?mode=spelling',
    emoji: '🔤',
    title: 'Spelling Stories',
    desc: 'Advanced: spell a word',
  },
];

export default function Home() {
  const { progress, level } = useProgress();
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width - 48, 480);
  const tileWidth = Math.floor((contentWidth - 3 * 10) / 4);
  const gameTileWidth = Math.floor((contentWidth - 10) / 2);
  const levelSpan = level.intoLevel + level.forNext;
  const levelPct = levelSpan > 0 ? Math.round((level.intoLevel / levelSpan) * 100) : 0;
  const summary = reviewSummary(progress, todayLocal());
  const dueCount = summary.dueCount;
  const scheduled = summary.scheduled;
  const readyCount = Math.min(dueCount, REVIEW_SESSION_SIZE);

  return (
    <PageScroll style={styles.scroll} contentContainerStyle={styles.container}>
      <Text style={styles.emoji}>👋 ✋ 🤟</Text>
      <Text style={[styles.title, { fontSize: width < 480 ? 26 : 30 }]}>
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

      {/* Games */}
      <View style={styles.gamesSection}>
        <Text style={styles.sectionTitle}>🎮 Choose a game</Text>
        <View style={styles.gameGrid}>
          {GAMES.map((game) => (
            <Link key={String(game.href)} href={game.href} asChild>
              <Pressable
                style={StyleSheet.flatten([styles.gameTile, { width: gameTileWidth }])}
                accessibilityRole="link"
              >
                <View style={styles.gameEmojiRow}>
                  <Text style={styles.gameEmoji}>{game.emoji}</Text>
                </View>
                <Text style={styles.gameTitle}>{game.title}</Text>
                <Text style={styles.gameDesc}>{game.desc}</Text>
              </Pressable>
            </Link>
          ))}
        </View>

        {/* From Memory */}
        {dueCount > 0 ? (
          <Link href="/review" asChild>
            <Pressable
              style={StyleSheet.flatten([styles.memoryCard, styles.memoryDue])}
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
          <View style={StyleSheet.flatten([styles.memoryCard])}>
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
          const prevPack = i > 0 ? LETTER_PACKS[i - 1] : undefined;
          const isNewPack =
            unlocked &&
            i > 0 &&
            packLetters.every((letter) => progress.deck[letter].hits <= 0);

          if (!unlocked) {
            return (
              <View key={i} style={styles.lockedPack}>
                <View style={styles.lockedPackRow}>
                  <Text style={styles.lockedPackTitle}>🔒 Pack {i + 1}</Text>
                  <Text style={styles.lockedPackLetters}>{packLetters.join(' ')}</Text>
                </View>
                {prevPack ? (
                  <Text style={styles.lockCaption}>
                    Unlocks after {MASTERY_HITS.practiced} exact signs of each:{' '}
                    {prevPack.join(', ')}.
                  </Text>
                ) : null}
              </View>
            );
          }

          const practiced = packLetters.filter(
            (letter) => signPhase(progress.deck[letter]) === 2,
          ).length;
          const recalled = packLetters.filter(
            (letter) => progress.deck[letter].box >= 2,
          ).length;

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
            </View>
          );
        })}
      </View>

      <Text style={styles.endings}>🏁 Endings collected: {progress.endings.length}</Text>

      <Link href="/contribute" style={styles.helpLink}>
        🤝 Help improve Sign Language Games!
      </Link>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  scroll: { backgroundColor: '#FFF9EC', flex: 1 },
  container: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 6,
  },
  emoji: { fontSize: 30, marginBottom: 0 },
  title: { fontWeight: '900', color: '#2B2D42', textAlign: 'center' },
  tagline: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FF6B6B',
    textAlign: 'center',
    marginBottom: 8,
  },

  /* Stats bar */
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    maxWidth: 480,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 12,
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

  gamesSection: { width: '100%', maxWidth: 480, marginTop: 14 },
  section: { width: '100%', maxWidth: 480, marginTop: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#2B2D42', marginBottom: 10 },

  /* Game tiles */
  gameGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gameTile: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 12,
    minHeight: 100,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  gameEmojiRow: { flexDirection: 'row' },
  gameEmoji: { fontSize: 24 },
  gameTitle: { fontSize: 17, fontWeight: '900', color: '#2B2D42', marginTop: 6 },
  gameDesc: { fontSize: 13, color: '#7A6A55', marginTop: 2 },

  /* From Memory card */
  memoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 18,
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
    marginTop: 0,
    marginBottom: -8,
    paddingVertical: 15,
    fontSize: 13,
    fontWeight: '700',
    color: '#3A86FF',
    textDecorationLine: 'underline',
  },
  modeText: { flex: 1 },
  modeTitle: { fontSize: 20, fontWeight: '900', color: '#2B2D42' },
  modeDesc: { fontSize: 14, color: '#7A6A55', marginTop: 2 },
  modeArrow: { fontSize: 24, fontWeight: '900', color: '#FF6B6B' },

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

  /* Locked pack row */
  lockedPack: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    opacity: 1,
    marginBottom: 10,
  },
  lockedPackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lockedPackTitle: { fontSize: 16, fontWeight: '900', color: '#2B2D42' },
  lockedPackLetters: { fontSize: 16, fontWeight: '900', color: '#7A6A55' },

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
  tileLetter: { fontSize: 20, fontWeight: '900', color: '#2B2D42', marginTop: 6 },
  badge: {
    marginTop: 8,
    borderRadius: 10,
    paddingVertical: 3,
    paddingHorizontal: 6,
  },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },

  endings: {
    marginTop: 24,
    fontSize: 15,
    fontWeight: '800',
    color: '#7A6A55',
  },

  helpLink: {
    marginTop: 18,
    paddingVertical: 14,
    fontSize: 14,
    fontWeight: '700',
    color: '#3A86FF',
    textDecorationLine: 'underline',
  },
});
