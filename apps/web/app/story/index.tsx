import {
  CHOICE_IDS,
  INTRO_SCENE_ID,
  getScene,
  type StoryChoice,
  type StoryScene,
} from '@sign-language-games/shared';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { postJSON } from '../../src/lib/api';

const KNOWN_SIGNS: readonly string[] = [
  'hello',
  'thank you',
  'goodbye',
  'hungry',
  'water',
  'coffee',
  'bus',
  'north',
];
const SETTING = 'a busy station cafe';
const GOAL = 'order something to eat and find your way around the station';

type GenerateResponse = { scene: StoryScene };

export default function Story() {
  const [sceneId, setSceneId] = useState<string>(INTRO_SCENE_ID);
  const [scene, setScene] = useState<StoryScene | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    try {
      setScene(getScene(sceneId) ?? null);
    } catch {
      setScene(null);
    } finally {
      setLoading(false);
    }
  }, [sceneId]);

  const choose = (choice: StoryChoice) => {
    if (!scene) return;
    setSceneId(choice.nextSceneId);
  };

  const generateNewScene = async () => {
    setGenerating(true);
    setError(null);
    try {
      const data = await postJSON<GenerateResponse>('/story/generate', {
        setting: SETTING,
        goal: GOAL,
        knownSigns: [...KNOWN_SIGNS],
      });
      setScene(data.scene);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the story generator.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>🗺️ Sign Quest</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#EF476F" />
      ) : !scene ? (
        <View style={styles.card}>
          <Text style={styles.sceneText}>The adventure needs a fresh start…</Text>
          <Text style={styles.hint}>Try generating a new scene below! ✨</Text>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.sceneText}>{scene.prompt}</Text>
          <View style={styles.choices}>
            {scene.choices.map((choice) => (
              <View key={choice.id} style={styles.choiceWrap}>
                <Text
                  accessibilityRole="button"
                  onPress={() => choose(choice)}
                  style={styles.choiceButton}
                >
                  {choice.text}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Text
        accessibilityRole="button"
        onPress={generating ? undefined : generateNewScene}
        style={[styles.generateButton, generating && styles.generateButtonDisabled]}
      >
        {generating ? 'Generating… ✨' : 'Generate new scene 🎲'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9EC',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  heading: { fontSize: 24, fontWeight: '900', color: '#4A3B2A', marginBottom: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 28,
    width: '100%',
    maxWidth: 480,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  sceneText: { fontSize: 18, color: '#4A3B2A', textAlign: 'center', lineHeight: 26 },
  hint: { fontSize: 14, color: '#7A6A55', marginTop: 10 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 24 },
  choiceWrap: { borderRadius: 18, overflow: 'hidden' },
  choiceButton: {
    backgroundColor: '#FFD166',
    color: '#4A3B2A',
    fontSize: 16,
    fontWeight: '800',
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  generateButton: {
    marginTop: 24,
    backgroundColor: '#118AB2',
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    borderRadius: 16,
    paddingHorizontal: 28,
    paddingVertical: 14,
    overflow: 'hidden',
  },
  generateButtonDisabled: { opacity: 0.6 },
  error: { color: '#EF476F', marginTop: 12, textAlign: 'center' },
});

// CHOICE_IDS is re-exported here for tooling/lint friendliness; the scene's own
// choices drive the buttons rendered above.
export const _choiceIds = CHOICE_IDS;
