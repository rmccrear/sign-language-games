import {
  GENRES,
  genreEndingIds,
  SPELLING_STORIES,
  type GenreId,
  type SpellingGenreId,
  type StoryMode,
} from '@sign-language-games/shared';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { PageScroll } from '../nav/PageScroll';
import { copy } from '../copy/en';
import { Tappable } from '../ui/Tappable';
import { colors, fontSize, fontWeight, layout, lineHeight, radius, shadow, space } from '../ui/theme';

/** One colour per story, on the card's edge. Never used for text. */
const ACCENTS: Record<SpellingGenreId, string> = {
  adventure: colors.orange,
  fantasy: colors.teal,
  space: colors.blue,
  mystery: colors.yellow,
  spooky: colors.purple,
  everyday: colors.coral,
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
    ? copy.genrePicker.cardA11yWithEndings(title, blurb, found, endingIds.length)
    : copy.genrePicker.cardA11y(title, blurb);

  return (
    <Tappable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.card, compact && styles.cardCompact, { borderColor }]}
    >
      <Text style={compact ? styles.emojiCompact : styles.emoji} aria-hidden>
        {emoji}
      </Text>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.cardTitle}>{title}</Text>
          {endingIds ? (
            <Text style={styles.endings}>
              {copy.genrePicker.endings(found, endingIds.length)}
            </Text>
          ) : null}
        </View>
        <Text style={styles.blurb}>{blurb}</Text>
      </View>
    </Tappable>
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
    <Tappable
      accessibilityRole="tab"
      aria-selected={selected}
      onPress={() => {
        if (!selected) onSelect();
      }}
      style={[styles.tab, selected ? styles.tabSelected : styles.tabUnselected]}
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
          <Text style={styles.pillText}>{copy.genrePicker.advancedPill}</Text>
        </View>
      ) : null}
    </Tappable>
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
    mode === 'spelling' ? copy.genrePicker.subtitleSpelling : copy.genrePicker.subtitleLetters;

  return (
    <PageScroll style={styles.root} contentContainerStyle={styles.scroll}>
      <View role="tablist" aria-label={copy.genrePicker.tablistA11y} style={styles.tablist}>
        <ModeTab
          label={copy.genrePicker.tabLetters}
          selected={mode === 'letters'}
          onSelect={() => onMode('letters')}
        />
        <ModeTab
          label={copy.genrePicker.tabSpelling}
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
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: layout.pagePadNarrow, paddingBottom: space.xxxl, alignItems: 'center' },

  tablist: { flexDirection: 'row', gap: space.sm, width: '100%', maxWidth: 760 },
  tab: {
    flex: 1,
    minHeight: layout.button,
    borderRadius: radius.lg,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.sm,
  },
  tabSelected: { backgroundColor: colors.ink, borderColor: colors.ink },
  tabUnselected: { backgroundColor: colors.card, borderColor: colors.line },
  tabText: { fontSize: fontSize.md, fontWeight: fontWeight.black, textAlign: 'center' },
  tabTextOn: { color: colors.onDark },
  tabTextOff: { color: colors.ink },

  subtitle: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    marginTop: space.md,
    marginBottom: space.md,
    textAlign: 'center',
  },

  grid: {
    width: '100%',
    maxWidth: 760,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.md,
  },
  gridCompact: { gap: space.sm },
  card: {
    flexGrow: 1,
    flexBasis: 300,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 3,
    padding: space.lg,
    ...shadow.card,
  },
  cardCompact: { gap: space.md, padding: space.md },
  emoji: { fontSize: 44 },
  emojiCompact: { fontSize: fontSize.display },
  body: { flex: 1, gap: space.xs },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  cardTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.black, color: colors.ink, flexShrink: 1 },
  endings: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.bold,
    color: colors.ink,
    marginLeft: 'auto',
  },
  blurb: {
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
  },
  pill: {
    backgroundColor: colors.yellow,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: space.xxs,
  },
  pillText: { fontSize: fontSize.micro, fontWeight: fontWeight.bold, color: colors.ink },
});
