import {
  GENRES,
  genreEndingIds,
  SPELLING_STORIES,
  type GenreId,
  type SpellingGenreId,
  type StoryMode,
} from '@sign-language-games/shared';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const COLORS = {
  bg: '#FFF9EC',
  ink: '#2B2D42',
  card: '#FFFFFF',
  muted: '#8A7F70',
  advanced: '#FFD166',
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
  onPress: () => void;
  /** Optional pill shown next to the title (e.g. "Advanced"). */
  pill?: string;
  /** Stretch to the full section width instead of flexing in the grid. */
  fullWidth?: boolean;
};

function StoryCard({
  emoji,
  title,
  blurb,
  endingIds,
  endings,
  borderColor,
  onPress,
  pill,
  fullWidth = false,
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
      style={({ pressed }) => [
        styles.card,
        fullWidth && styles.cardFull,
        { borderColor },
        pressed && styles.cardPressed,
      ]}
    >
      <Text style={styles.emoji}>{emoji}</Text>
      <View style={styles.body}>
        {pill ? (
          <View style={styles.titleRow}>
            <Text style={styles.cardTitle}>{title}</Text>
            <View style={styles.pill}>
              <Text style={styles.pillText}>{pill}</Text>
            </View>
          </View>
        ) : (
          <Text style={styles.cardTitle}>{title}</Text>
        )}
        <Text style={styles.blurb}>{blurb}</Text>
        {endingIds ? (
          <Text style={styles.endings}>
            🏁 {found}/{endingIds.length} endings
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export function GenrePicker({ mode, endings, onPick, onMode }: GenrePickerProps) {
  if (mode === 'spelling') {
    return (
      <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>🔤 Spelling Stories</Text>
        <Text style={styles.subtitle}>
          What kind of story do you want to play? Spell a whole word to choose.
        </Text>
        <View style={styles.grid}>
          {SPELLING_STORIES.map((story) => (
            <StoryCard
              key={story.id}
              emoji={story.emoji}
              title={story.title}
              blurb={story.blurb}
              endingIds={story.endingIds}
              endings={endings}
              borderColor={ACCENTS[story.id]}
              onPress={() => onPick(story.id)}
            />
          ))}
        </View>
        <View style={styles.more}>
          <Text style={styles.sectionTitle}>Want something easier?</Text>
          <StoryCard
            emoji="🗺️"
            title="Sign Stories"
            blurb="Sign one letter to choose."
            endings={endings}
            borderColor={COLORS.advanced}
            onPress={() => onMode('letters')}
            fullWidth
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>🗺️ Sign Stories</Text>
      <Text style={styles.subtitle}>
        What kind of story do you want to play? Sign one letter to choose.
      </Text>
      <View style={styles.grid}>
        {GENRES.map((genre) => (
          <StoryCard
            key={genre.id}
            emoji={genre.emoji}
            title={genre.title}
            blurb={genre.blurb}
            endingIds={genreEndingIds(genre.id)}
            endings={endings}
            borderColor={ACCENTS[genre.id]}
            onPress={() => onPick(genre.id)}
          />
        ))}
      </View>
      <View style={styles.more}>
        <Text style={styles.sectionTitle}>Ready for more?</Text>
        <StoryCard
          emoji="🔤"
          title="Spelling Stories"
          blurb="Spell a whole word to choose. Start with ten letters and add more as you go."
          endings={endings}
          borderColor={COLORS.advanced}
          onPress={() => onMode('spelling')}
          pill="Advanced"
          fullWidth
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: 20, paddingBottom: 48, alignItems: 'center' },
  title: { fontSize: 30, fontWeight: '900', color: COLORS.ink, marginTop: 8 },
  subtitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.muted,
    marginTop: 4,
    marginBottom: 18,
    textAlign: 'center',
  },
  grid: {
    width: '100%',
    maxWidth: 760,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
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
  cardFull: {
    flexGrow: 0,
    flexBasis: 'auto',
    width: '100%',
  },
  cardPressed: { opacity: 0.7 },
  emoji: { fontSize: 44 },
  body: { flex: 1, gap: 4 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardTitle: { fontSize: 20, fontWeight: '900', color: COLORS.ink },
  pill: {
    backgroundColor: COLORS.advanced,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  pillText: { fontSize: 11, fontWeight: '800', color: COLORS.ink },
  blurb: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: COLORS.muted },
  endings: { fontSize: 12, fontWeight: '800', color: COLORS.ink, marginTop: 2 },
  more: {
    width: '100%',
    maxWidth: 760,
    marginTop: 26,
    gap: 12,
  },
  sectionTitle: { fontSize: 20, fontWeight: '900', color: COLORS.ink },
});
