import { GENRES, genreEndingIds, type GenreId } from '@sign-language-games/shared';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const COLORS = {
  bg: '#FFF9EC',
  ink: '#2B2D42',
  card: '#FFFFFF',
  muted: '#8A7F70',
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
  onPick: (id: GenreId) => void;
};

export function GenrePicker({ endings, onPick }: GenrePickerProps) {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>🗺️ Sign Stories</Text>
      <Text style={styles.subtitle}>What kind of story do you want to play?</Text>
      <View style={styles.grid}>
        {GENRES.map((genre) => {
          const ids = genreEndingIds(genre.id);
          const found = ids.filter((id) => endings.includes(id)).length;
          return (
            <Pressable
              key={genre.id}
              accessibilityRole="button"
              accessibilityLabel={`${genre.title}: ${genre.blurb} ${found} of ${ids.length} endings found`}
              onPress={() => onPick(genre.id)}
              style={({ pressed }) => [
                styles.card,
                { borderColor: ACCENTS[genre.id] },
                pressed && styles.cardPressed,
              ]}
            >
              <Text style={styles.emoji}>{genre.emoji}</Text>
              <View style={styles.body}>
                <Text style={styles.cardTitle}>{genre.title}</Text>
                <Text style={styles.blurb}>{genre.blurb}</Text>
                <Text style={styles.endings}>
                  🏁 {found}/{ids.length} endings
                </Text>
              </View>
            </Pressable>
          );
        })}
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
  cardPressed: { opacity: 0.7 },
  emoji: { fontSize: 44 },
  body: { flex: 1, gap: 4 },
  cardTitle: { fontSize: 20, fontWeight: '900', color: COLORS.ink },
  blurb: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: COLORS.muted },
  endings: { fontSize: 12, fontWeight: '800', color: COLORS.ink, marginTop: 2 },
});
