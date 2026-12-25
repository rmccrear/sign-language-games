import { Link, type Href } from 'expo-router';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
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
import { Tappable } from '../src/ui/Tappable';
import {
  cardStyle,
  colors,
  fontSize,
  fontWeight,
  layout,
  linkStyle,
  radius,
  space,
} from '../src/ui/theme';

/** Tinted badges with dark text: readable at this size, unlike white on a bright fill. */
const MASTERY_BADGE: Record<Mastery, { label: string; bg: string; fg: string }> = {
  new: { label: 'new', bg: colors.line, fg: colors.inkSoft },
  seen: { label: 'seen', bg: colors.blueTint, fg: colors.blueDeep },
  practiced: { label: 'practiced', bg: colors.coralTint, fg: colors.coralDeep },
  fluent: { label: 'fluent', bg: colors.tealTint, fg: colors.tealDeep },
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

const GRID_GAP = space.sm + space.xxs;
/** From this width the Sign Deck sits beside the games instead of under them. */
const TWO_COLUMNS = 900;
const COLUMN_GAP = space.xxxl;

export default function Home() {
  const { progress, level } = useProgress();
  const { width } = useWindowDimensions();
  const twoColumns = width >= TWO_COLUMNS;
  const pagePad = width < layout.phone ? layout.pagePadNarrow : layout.pagePad;
  const contentWidth = twoColumns
    ? Math.floor((Math.min(width - 2 * pagePad, 2 * layout.column + COLUMN_GAP) - COLUMN_GAP) / 2)
    : Math.min(width - 2 * pagePad, layout.column);
  const tileWidth = Math.floor((contentWidth - 3 * GRID_GAP) / 4);
  const gameTileWidth = Math.floor((contentWidth - GRID_GAP) / 2);
  const levelSpan = level.intoLevel + level.forNext;
  const levelPct = levelSpan > 0 ? Math.round((level.intoLevel / levelSpan) * 100) : 0;
  const summary = reviewSummary(progress, todayLocal());
  const dueCount = summary.dueCount;
  const scheduled = summary.scheduled;
  const readyCount = Math.min(dueCount, REVIEW_SESSION_SIZE);

  const play = (
    <View style={{ width: contentWidth }}>
      {/* Stats bar */}
      <View style={styles.statsBar}>
        <View style={styles.levelBlock}>
          <Text style={styles.levelLabel}>⭐ Level {level.level}</Text>
          <View
            style={styles.barTrack}
            role="progressbar"
            aria-label={`Level ${level.level} progress`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={levelPct}
          >
            <View style={[styles.barFill, { width: `${levelPct}%` }]} />
          </View>
          <Text style={styles.statLabel}>{level.forNext} XP to level {level.level + 1}</Text>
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
      <Text style={styles.sectionTitle} role="heading" aria-level={2}>
        🎮 Choose a game
      </Text>
      <View style={styles.grid}>
        {GAMES.map((game) => (
          <Link key={String(game.href)} href={game.href} asChild>
            <Tappable
              style={StyleSheet.flatten([styles.gameTile, { width: gameTileWidth }])}
              hoverStyle={styles.tileHover}
              accessibilityRole="link"
              accessibilityLabel={`${game.title}: ${game.desc}`}
            >
              <Text style={styles.gameEmoji} aria-hidden>
                {game.emoji}
              </Text>
              <Text style={styles.gameTitle}>{game.title}</Text>
              <Text style={styles.gameDesc}>{game.desc}</Text>
            </Tappable>
          </Link>
        ))}
      </View>

      {/* From Memory */}
      {dueCount > 0 ? (
        <Link href="/review" asChild>
          <Tappable
            style={StyleSheet.flatten([styles.memoryCard, styles.memoryDue])}
            accessibilityRole="link"
            accessibilityLabel={`From Memory: ${readyCount} sign${readyCount === 1 ? '' : 's'} ready`}
          >
            <View style={styles.modeText}>
              <Text style={styles.modeTitle}>🧠 From Memory</Text>
              <Text style={[styles.modeDesc, styles.modeDescOnFill]}>
                {`${readyCount} sign${readyCount === 1 ? '' : 's'} ready`}
              </Text>
            </View>
            <Text style={styles.modeArrow} aria-hidden>
              →
            </Text>
          </Tappable>
        </Link>
      ) : (
        <View style={styles.memoryCard}>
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
  );

  const deck = (
    <View style={{ width: contentWidth }}>
      <Text style={styles.sectionTitle} role="heading" aria-level={2}>
        🗂️ Sign Deck
      </Text>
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
                  <Text style={styles.packTitle} role="heading" aria-level={3}>
                    Pack {i + 1}
                  </Text>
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
                      <Tappable
                        style={StyleSheet.flatten([styles.tile, { width: tileWidth }])}
                        hoverStyle={styles.tileHover}
                        accessibilityRole="link"
                        accessibilityLabel={`Sign card ${lesson.letter}, ${badge.label}`}
                      >
                        <Image
                          source={SIGN_IMAGES[lesson.letter]}
                          style={imageSize}
                          resizeMode="contain"
                          accessibilityLabel={`${lesson.letter} handshape ${lesson.emoji}`}
                        />
                        <Text style={styles.tileLetter}>{lesson.letter}</Text>
                        <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                          <Text style={[styles.badgeText, { color: badge.fg }]}>{badge.label}</Text>
                        </View>
                      </Tappable>
                    </Link>
                  );
                })}
              </View>
            </View>
          );
        })}
    </View>
  );

  return (
    <PageScroll style={styles.scroll} contentContainerStyle={[styles.container, { paddingHorizontal: pagePad }]}>
      <Text style={styles.emoji} aria-hidden>
        👋 ✋ 🤟
      </Text>
      <Text style={styles.title} role="heading" aria-level={1}>
        Sign Language Games
      </Text>
      <Text style={styles.tagline}>Your hands are the controller</Text>

      <View style={twoColumns ? styles.columns : styles.stack}>
        {play}
        {deck}
      </View>

      <Text style={styles.endings}>🏁 Endings collected: {progress.endings.length}</Text>

      <Link href="/contribute" style={styles.helpLink}>
        🤝 Help improve Sign Language Games!
      </Link>
    </PageScroll>
  );
}

const tileBase = {
  ...cardStyle,
  borderWidth: 2,
  borderColor: colors.card,
} as const;

const styles = StyleSheet.create({
  scroll: { backgroundColor: colors.bg, flex: 1 },
  container: {
    alignItems: 'center',
    paddingTop: space.lg,
    paddingBottom: space.xxxl,
  },
  emoji: { fontSize: 30 },
  title: {
    fontSize: fontSize.h1,
    fontWeight: fontWeight.black,
    color: colors.ink,
    textAlign: 'center',
    marginTop: space.xs,
  },
  tagline: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    color: colors.coralDeep,
    textAlign: 'center',
    marginTop: space.xs,
    marginBottom: space.lg,
  },
  stack: { alignItems: 'center', gap: space.xxl },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: COLUMN_GAP },

  /* Stats bar */
  statsBar: {
    ...cardStyle,
    flexDirection: 'row',
    alignItems: 'center',
    padding: space.md,
    marginBottom: space.xxl,
  },
  levelBlock: { flex: 1, paddingRight: space.sm },
  levelLabel: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.black,
    color: colors.ink,
    marginBottom: space.sm,
  },
  barTrack: {
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.yellowSoft,
    overflow: 'hidden',
  },
  barFill: { height: 10, borderRadius: radius.pill, backgroundColor: colors.teal },
  statDivider: { width: 1, alignSelf: 'stretch', backgroundColor: colors.line, marginHorizontal: space.md },
  stat: { alignItems: 'center', minWidth: 64 },
  statValue: { fontSize: fontSize.xl, fontWeight: fontWeight.black, color: colors.ink },
  statLabel: { fontSize: fontSize.xs, color: colors.inkSoft, marginTop: space.xs },

  sectionTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.black,
    color: colors.ink,
    marginBottom: space.md,
  },

  /* Game tiles */
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP },
  gameTile: { ...tileBase, padding: space.md, minHeight: 104 },
  /* Hover lifts the yellow edge in, so the page does not flicker. */
  tileHover: { borderColor: colors.yellow },
  gameEmoji: { fontSize: 24 },
  gameTitle: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.black,
    color: colors.ink,
    marginTop: space.sm,
  },
  gameDesc: { fontSize: fontSize.sm, color: colors.inkSoft, marginTop: space.xxs },

  /* From Memory card */
  memoryCard: {
    ...tileBase,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    marginTop: GRID_GAP,
    minHeight: 68,
  },
  memoryDue: { backgroundColor: colors.teal, borderColor: colors.teal },
  memoryLink: {
    ...linkStyle,
    // 44px to hit, without making the card taller.
    paddingVertical: 14,
    marginBottom: -space.sm,
    alignSelf: 'flex-start',
  },
  modeText: { flex: 1 },
  modeTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.black, color: colors.ink },
  modeDesc: { fontSize: fontSize.sm, color: colors.inkSoft, marginTop: space.xxs },
  modeDescOnFill: { color: colors.ink, fontWeight: fontWeight.medium },
  modeArrow: { fontSize: 24, fontWeight: fontWeight.black, color: colors.ink },

  /* Sign Deck packs */
  pack: { marginBottom: space.xl },
  packHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.sm,
  },
  packTitleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  packTitle: { fontSize: fontSize.md, fontWeight: fontWeight.black, color: colors.ink },
  packProgress: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.inkSoft,
    flexShrink: 1,
    textAlign: 'right',
    marginLeft: space.sm,
  },
  newPill: {
    backgroundColor: colors.tealTint,
    borderRadius: radius.pill,
    paddingVertical: space.xxs,
    paddingHorizontal: space.sm,
  },
  newPillText: { fontSize: fontSize.xs, fontWeight: fontWeight.black, color: colors.tealDeep },
  lockCaption: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    marginTop: space.sm,
  },

  /* Locked pack row */
  lockedPack: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    padding: space.md,
    marginBottom: GRID_GAP,
  },
  lockedPackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lockedPackTitle: { fontSize: fontSize.md, fontWeight: fontWeight.black, color: colors.ink },
  lockedPackLetters: { fontSize: fontSize.md, fontWeight: fontWeight.black, color: colors.inkSoft },

  /* Sign Deck tiles */
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP },
  tile: {
    ...tileBase,
    paddingVertical: space.sm,
    paddingHorizontal: space.xs,
    alignItems: 'center',
  },
  tileLetter: {
    fontSize: fontSize.xl,
    fontWeight: fontWeight.black,
    color: colors.ink,
    marginTop: space.xs,
  },
  badge: {
    marginTop: space.xs,
    borderRadius: radius.pill,
    paddingVertical: space.xxs,
    paddingHorizontal: space.sm,
  },
  badgeText: { fontSize: fontSize.micro, fontWeight: fontWeight.bold },

  endings: {
    marginTop: space.xxl,
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.inkSoft,
  },
  helpLink: {
    ...linkStyle,
    marginTop: space.sm,
    paddingVertical: 14,
  },
});
