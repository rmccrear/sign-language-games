import {
  GENRES,
  genreEndingIds,
  SPELLING_STORY,
  spellingEndingIds,
  type GenreId,
  type StoryId,
} from '@sign-language-games/shared';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const COLORS = {
  bg: '#FFF9EC',
  ink: '#2B2D42',
  card: '#FFFFFF',
  muted: '#8A7F70',
  advanced: '#FFD166',
};

const ACCENTS: Record<GenreId, string> = {
  fantasy: '#2EC4B6',
  space: '#3A86FF',
  mystery: '#FFD166',
  spooky: '#9B5DE5',
  everyday: '#FF6B6B',
};

export type GenrePickerProps = {
  /** Scene ids of every ending the player has collected. */
  endings: readonly string[];
  onPick: (id: StoryId) => void;
};

type StoryCardProps = {
  id: StoryId;
  emoji: string;
  title: string;
  blurb: string;
  endingIds: readonly string[];
  endings: readonly string[];
  borderColor: string;
  onPick: (id: StoryId) => void;
  /** Optional pill shown next to the title (e.g. "Advanced"). */
  pill?: string;
  /** Stretch to the full section width instead of flexing in the grid. */
  fullWidth?: boolean;
};

function StoryCard({
  id,
  emoji,
  title,
  blurb,
  endingIds,
  endings,
  borderColor,
  onPick,
  pill,
  fullWidth = false,
}: StoryCardProps) {
  const found = endingIds.filter((ending) => endings.includes(ending)).length;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${blurb} ${found} of ${endingIds.length} endings found`}
      onPress={() => onPick(id)}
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
        <Text style={styles.endings}>
          🏁 {found}/{endingIds.length} endings
        </Text>
      </View>
    </Pressable>
  );
}

export function GenrePicker({ endings, onPick }: GenrePickerProps) {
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
            id={genre.id}
            emoji={genre.emoji}
            title={genre.title}
            blurb={genre.blurb}
            endingIds={genreEndingIds(genre.id)}
            endings={endings}
            borderColor={ACCENTS[genre.id]}
            onPick={onPick}
          />
        ))}
      </View>
      <View style={styles.more}>
        <Text style={styles.sectionTitle}>Ready for more?</Text>
        <StoryCard
          id={SPELLING_STORY.id}
          emoji={SPELLING_STORY.emoji}
          title={SPELLING_STORY.title}
          blurb={SPELLING_STORY.blurb}
          endingIds={spellingEndingIds}
          endings={endings}
          borderColor={COLORS.advanced}
          onPick={onPick}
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
