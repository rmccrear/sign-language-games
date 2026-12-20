import {
  GENRES,
  genreEndingIds,
  SPELLING_STORIES,
  type GenreId,
  type SpellingGenreId,
  type StoryMode,
} from '@sign-language-games/shared';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { PageScroll } from '../nav/PageScroll';

const COLORS = {
  bg: '#FFF9EC',
  ink: '#2B2D42',
  card: '#FFFFFF',
  muted: '#8A7F70',
  advanced: '#FFD166',
  creamBorder: '#F0E4CC',
};

const ACCENTS: Record<SpellingGenreId, string> = {
  adventure: '#FB8500',
  fantasy: '#2EC4B6',
  space: '#3A86FF',
  mystery: '#FFD166',
  spooky: '#9B5DE5',
  everyday: '#FF6B6B',
};

export type GenrePickerProps = {
  mode: StoryMode;
  /** Scene ids of every ending the player has collected. */
  endings: readonly string[];
  onPick: (genre: GenreId | SpellingGenreId) => void;
  onMode: (mode: StoryMode) => void;
};

type StoryCardProps = {
  emoji: string;
  title: string;
  blurb: string;
  /** Endings of this story; omitted when the card has no ending count. */
  endingIds?: readonly string[];
  endings: readonly string[];
  borderColor: string;
  compact: boolean;
  onPress: () => void;
};

function StoryCard({
  emoji,
  title,
  blurb,
  endingIds,
  endings,
  borderColor,
  compact,
  onPress,
}: StoryCardProps) {
  const found = endingIds ? endingIds.filter((ending) => endings.includes(ending)).length : 0;
  const label = endingIds
    ? `${title}: ${blurb} ${found} of ${endingIds.length} endings found`
    : `${title}: ${blurb}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) =>
        StyleSheet.flatten([
          styles.card,
          compact && styles.cardCompact,
          { borderColor },
          pressed && styles.cardPressed,
        ])
      }
    >
      <Text style={compact ? styles.emojiCompact : styles.emoji}>{emoji}</Text>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.cardTitle}>{title}</Text>
          {endingIds ? (
            <Text style={styles.endings}>
              🏁 {found}/{endingIds.length} endings
            </Text>
          ) : null}
        </View>
        <Text style={styles.blurb}>{blurb}</Text>
      </View>
    </Pressable>
  );
}

type ModeTabProps = {
  label: string;
  selected: boolean;
  /** Show the small 'Advanced' pill inside the tab. */
  pill?: boolean;
  onSelect: () => void;
};

function ModeTab({ label, selected, pill = false, onSelect }: ModeTabProps) {
  return (
    <Pressable
      accessibilityRole="tab"
      aria-selected={selected}
      onPress={() => {
        if (!selected) onSelect();
      }}
      style={StyleSheet.flatten([
        styles.tab,
        selected ? styles.tabSelected : styles.tabUnselected,
      ])}
    >
      <Text
        style={StyleSheet.flatten([
          styles.tabText,
          selected ? styles.tabTextOn : styles.tabTextOff,
        ])}
      >
        {label}
      </Text>
      {pill ? (
        <View style={styles.pill}>
          <Text style={styles.pillText}>Advanced</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

type StoryEntry = {
  key: string;
  emoji: string;
  title: string;
  blurb: string;
  endingIds: readonly string[];
  borderColor: string;
  onPress: () => void;
};

export function GenrePicker({ mode, endings, onPick, onMode }: GenrePickerProps) {
  const { width } = useWindowDimensions();
  const compact = width < 480;

  const stories: StoryEntry[] =
    mode === 'spelling'
      ? SPELLING_STORIES.map((story) => ({
          key: story.id,
          emoji: story.emoji,
          title: story.title,
          blurb: story.blurb,
          endingIds: story.endingIds,
          borderColor: ACCENTS[story.id],
          onPress: () => onPick(story.id),
        }))
      : GENRES.map((genre) => ({
          key: genre.id,
          emoji: genre.emoji,
          title: genre.title,
          blurb: genre.blurb,
          endingIds: genreEndingIds(genre.id),
          borderColor: ACCENTS[genre.id],
          onPress: () => onPick(genre.id),
        }));

  const subtitle =
    mode === 'spelling'
      ? 'Pick a story. Spell a whole word to choose what happens.'
      : 'Pick a story. Sign one letter to choose what happens.';

  return (
    <PageScroll style={styles.root} contentContainerStyle={styles.scroll}>
      <View role="tablist" style={styles.tablist}>
        <ModeTab
          label="🗺️ Sign a letter"
          selected={mode === 'letters'}
          onSelect={() => onMode('letters')}
        />
        <ModeTab
          label="🔤 Spell a word"
          selected={mode === 'spelling'}
          pill={!compact}
          onSelect={() => onMode('spelling')}
        />
      </View>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <View style={StyleSheet.flatten([styles.grid, compact && styles.gridCompact])}>
        {stories.map((story) => (
          <StoryCard
            key={story.key}
            emoji={story.emoji}
            title={story.title}
            blurb={story.blurb}
            endingIds={story.endingIds}
            endings={endings}
            borderColor={story.borderColor}
            compact={compact}
            onPress={story.onPress}
          />
        ))}
      </View>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 16, paddingBottom: 72, alignItems: 'center' },

  tablist: { flexDirection: 'row', gap: 8, width: '100%', maxWidth: 760 },
  tab: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 8,
  },
  tabSelected: { backgroundColor: COLORS.ink, borderColor: COLORS.ink },
  tabUnselected: { backgroundColor: COLORS.card, borderColor: COLORS.creamBorder },
  tabText: { fontSize: 15, fontWeight: '900', textAlign: 'center' },
  tabTextOn: { color: '#FFFFFF' },
  tabTextOff: { color: COLORS.ink },

  subtitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.muted,
    marginTop: 10,
    marginBottom: 12,
    textAlign: 'center',
  },

  grid: {
    width: '100%',
    maxWidth: 760,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  gridCompact: { gap: 10 },
  card: {
    flexGrow: 1,
    flexBasis: 300,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 3,
    padding: 18,
  },
  cardCompact: { gap: 12, padding: 12 },
  cardPressed: { opacity: 0.7 },
  emoji: { fontSize: 44 },
  emojiCompact: { fontSize: 34 },
  body: { flex: 1, gap: 4 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardTitle: { fontSize: 20, fontWeight: '900', color: COLORS.ink, flexShrink: 1 },
  endings: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.ink,
    marginLeft: 'auto',
  },
  blurb: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: COLORS.muted },
  pill: {
    backgroundColor: COLORS.advanced,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pillText: { fontSize: 11, fontWeight: '800', color: COLORS.ink },
});
