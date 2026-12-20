import {
  getWorld,
  WORLDS,
  type ChattyState,
  type StoryPart,
  type WorldId,
} from '@sign-language-games/shared/chatty';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const COLORS = {
  bg: '#FFF9EC',
  ink: '#2B2D42',
  card: '#FFFFFF',
  muted: '#8A7F70',
};

const ACCENTS: Record<WorldId, string> = {
  fantasy: '#2EC4B6',
  space: '#3A86FF',
};

const START_OPTIONS: readonly { part: StoryPart; label: string }[] = [
  { part: 'beginning', label: 'Start a new tale' },
  { part: 'middle', label: 'Jump into the middle' },
  { part: 'end', label: 'Head for the big finish' },
];

export type ChattyPickerProps = {
  saved: Readonly<Record<WorldId, ChattyState | null>>;
  onContinue: (world: WorldId) => void;
  onStart: (world: WorldId, part: StoryPart) => void;
};

export function ChattyPicker({ saved, onContinue, onStart }: ChattyPickerProps) {
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.scroll}>
      <Text style={styles.title}>💬 Chatty Stories</Text>
      <Text style={styles.subtitle}>
        Wander a world that is written as you go. Sign a letter to choose what you do.
      </Text>
      <View style={styles.grid}>
        {WORLDS.map((world) => {
          const state = saved[world.id] ?? null;
          const accent = ACCENTS[world.id];
          const placeName = state
            ? getWorld(world.id).places.find((place) => place.id === state.place)?.name ??
              state.place
            : '';
          const friendCount = state ? state.met.length : 0;
          const friendWord = friendCount === 1 ? 'friend' : 'friends';

          return (
            <View key={world.id} style={[styles.card, { borderColor: accent }]}>
              <View style={styles.header}>
                <Text style={styles.emoji}>{world.emoji}</Text>
                <View style={styles.body}>
                  <Text style={styles.cardTitle}>{world.title}</Text>
                  <Text style={styles.blurb}>{world.blurb}</Text>
                </View>
              </View>

              <View style={styles.actions}>
                {state ? (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Continue ${world.title} from ${placeName}, with ${friendCount} ${friendWord} met`}
                      onPress={() => onContinue(world.id)}
                      style={({ pressed }) => [
                        styles.button,
                        styles.filledButton,
                        { backgroundColor: accent },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={[styles.buttonText, styles.filledText]}>▶ Continue</Text>
                    </Pressable>
                    <Text style={styles.caption}>
                      {`${placeName} · ${friendCount} ${friendWord} met`}
                    </Text>
                    <Text style={styles.savedNote}>
                      Or start again (this replaces your saved story):
                    </Text>
                  </>
                ) : null}

                {START_OPTIONS.map((option) => (
                  <Pressable
                    key={option.part}
                    accessibilityRole="button"
                    accessibilityLabel={`${option.label} in ${world.title}`}
                    onPress={() => onStart(world.id, option.part)}
                    style={({ pressed }) => [
                      styles.button,
                      styles.outlinedButton,
                      { borderColor: accent },
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.buttonText}>{option.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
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
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 3,
    padding: 18,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  emoji: { fontSize: 44 },
  body: { flex: 1, gap: 4 },
  cardTitle: { fontSize: 20, fontWeight: '900', color: COLORS.ink },
  blurb: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: COLORS.muted },
  actions: { gap: 10 },
  button: {
    minHeight: 44,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  filledButton: { borderWidth: 0 },
  outlinedButton: { borderWidth: 2, backgroundColor: COLORS.card },
  pressed: { opacity: 0.75 },
  buttonText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
    textAlign: 'center',
    flexShrink: 1,
  },
  filledText: { color: '#FFFFFF' },
  caption: { fontSize: 13, fontWeight: '800', color: COLORS.ink, textAlign: 'center' },
  savedNote: { fontSize: 12, fontWeight: '700', color: COLORS.muted },
});
