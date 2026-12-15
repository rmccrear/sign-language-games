import {
  CHOICE_IDS,
  INTRO_SCENE_ID,
  getScene,
  signPhase,
  type StoryChoice,
  type StoryChoiceId,
  type StoryScene,
} from '@sign-language-games/shared';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { DebugOverlay } from '../../src/hand/DebugOverlay';
import { HandCamera } from '../../src/hand/HandCamera';
import { useSignInput } from '../../src/hand/useSignInput';
import { postJSON } from '../../src/lib/api';
import { SIGN_ASPECT, SIGN_IMAGES, fitSign } from '../../src/lib/signImages';
import { useProgress } from '../../src/progress/ProgressProvider';
import XpToast from '../../src/progress/XpToast';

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
const XP_PER_CHOICE = 15;

type GenerateResponse = { scene: StoryScene };

const COLORS = {
  bg: '#FFF9EC',
  coral: '#FF6B6B',
  green: '#2EC4B6',
  blue: '#3A86FF',
  yellow: '#FFD166',
  ink: '#2B2D42',
  card: '#FFFFFF',
  border: '#F0E4CC',
  muted: '#8A7F70',
  track: '#F1E8D6',
};

const ACCENTS: Record<StoryChoiceId, string> = {
  A: COLORS.coral,
  B: COLORS.green,
  C: COLORS.blue,
  D: COLORS.yellow,
};

/** A scene is terminal when every choice loops back to the intro (or it is missing). */
function isTerminalScene(scene: StoryScene | undefined): boolean {
  if (!scene) return true;
  if (scene.choices.length === 0) return true;
  return scene.choices.every((choice) => choice.nextSceneId === INTRO_SCENE_ID);
}

function isChoiceId(value: string): value is StoryChoiceId {
  return value === 'A' || value === 'B' || value === 'C' || value === 'D';
}

export default function Story() {
  const { width } = useWindowDimensions();
  const narrow = width < 760;

  const { debug } = useLocalSearchParams<{ debug?: string }>();
  const showDebug = debug === '1';

  const [sceneId, setSceneId] = useState<string>(INTRO_SCENE_ID);
  const [scene, setScene] = useState<StoryScene | null>(null);
  const [isGenerated, setIsGenerated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [outcome, setOutcome] = useState<StoryChoice | null>(null);
  const [xpToast, setXpToast] = useState<{ id: number; xp: number } | null>(null);
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const [peeked, setPeeked] = useState<ReadonlySet<StoryChoiceId>>(new Set());

  const { dispatch, progress } = useProgress();

  // The confirm handler is created after `useSignInput` (it needs `input.reset`),
  // so we route the callback through a ref to avoid a cycle.
  const confirmRef = useRef<(letter: StoryChoiceId) => void>(() => {});

  const input = useSignInput({
    mode: 'choose',
    candidates: CHOICE_IDS,
    onConfirm: (letter: string) => {
      if (isChoiceId(letter)) {
        confirmRef.current(letter);
      }
    },
  });

  // --- existing data behaviour: load the scene for the current sceneId ---
  useEffect(() => {
    setPeeked(new Set());
    setLoading(true);
    setError(null);
    try {
      setScene(getScene(sceneId) ?? null);
    } catch {
      setScene(null);
    } finally {
      setLoading(false);
    }
    setIsGenerated(false);
    setOutcome(null);
  }, [sceneId]);

  useEffect(() => {
    if (!xpToast) return;
    const timer = setTimeout(() => setXpToast(null), 2200);
    return () => clearTimeout(timer);
  }, [xpToast]);

  useEffect(() => {
    if (!celebrate) return;
    const timer = setTimeout(() => setCelebrate(null), 2600);
    return () => clearTimeout(timer);
  }, [celebrate]);

  const awardXp = useCallback((amount: number) => {
    setXpToast({ id: Date.now(), xp: amount });
  }, []);

  const choose = useCallback(
    (letter: StoryChoiceId) => {
      if (!scene) return;
      const choice = scene.choices.find((c) => c.id === letter);
      if (!choice) return;

      setCelebrate(null);
      dispatch({ type: 'story-choice', sceneId: scene.id, letter });

      // Generated scenes point at scene ids that do not exist in shared data,
      // so they always resolve to an outcome card instead of a new scene.
      if (isGenerated) {
        dispatch({ type: 'ending-reached', sceneId: choice.nextSceneId });
        setOutcome(choice);
        awardXp(XP_PER_CHOICE);
        // The hand that confirmed is usually still held: wait for a release.
        input.reset({ requireRelease: true });
        return;
      }

      const nextSceneId = choice.nextSceneId;
      if (isTerminalScene(getScene(nextSceneId))) {
        dispatch({ type: 'ending-reached', sceneId: nextSceneId });
        setCelebrate('🎉 Scene complete!');
      }

      awardXp(XP_PER_CHOICE);
      setStep((current) => current + 1);
      setSceneId(nextSceneId);
      // The hand that confirmed is usually still held: wait for a release so
      // we do not instantly confirm the next scene's choice too.
      input.reset({ requireRelease: true });
    },
    [scene, isGenerated, dispatch, awardXp, input],
  );

  useEffect(() => {
    confirmRef.current = choose;
  }, [choose]);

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
      setIsGenerated(true);
      setOutcome(null);
      setCelebrate(null);
      setPeeked(new Set());
      input.reset({ requireRelease: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the story generator.');
    } finally {
      setGenerating(false);
    }
  };

  const backToCafe = () => {
    setOutcome(null);
    setIsGenerated(false);
    setCelebrate(null);
    setStep(1);
    setPeeked(new Set());
    setScene(getScene(INTRO_SCENE_ID) ?? null);
    setSceneId(INTRO_SCENE_ID);
    input.reset({ requireRelease: true });
  };

  const activeLetter = input.current.letter ?? null;
  const activeChoice =
    activeLetter && isChoiceId(activeLetter) ? activeLetter : null;
  const holdProgress = Math.min(1, Math.max(0, input.hold.progress));
  const holdWidth = `${Math.round(holdProgress * 100)}%` as `${number}%`;
  const handSeen = input.current.score > 0;
  const cameraHighlight: 'none' | 'good' | 'bad' = activeLetter
    ? 'good'
    : handSeen
      ? 'bad'
      : 'none';

  /**
   * The one status message used by both the dark overlay (wide) and the light
   * camera bar (narrow), so the wording never drifts between layouts.
   */
  const renderStatus = (onLight: boolean) => {
    const textStyle = onLight ? styles.barStatusText : styles.cameraStatusText;
    const hintStyle = onLight ? styles.barStatusHint : styles.cameraStatusHint;
    const trackStyle = onLight ? styles.barHoldTrack : styles.cameraHoldTrack;

    if (input.waitingForRelease) {
      return (
        <Text style={textStyle}>Drop your hand to sign the next choice ✋</Text>
      );
    }

    if (activeChoice) {
      return (
        <>
          <Text style={textStyle}>Signing {activeChoice}… hold it!</Text>
          <View style={trackStyle}>
            <View
              style={[
                styles.cameraHoldFill,
                { width: holdWidth, backgroundColor: ACCENTS[activeChoice] },
              ]}
            />
          </View>
        </>
      );
    }

    if (handSeen) {
      return (
        <>
          <Text style={textStyle}>I see your hand — make a handshape</Text>
          {input.current.hints[0] ? (
            <Text style={hintStyle}>{input.current.hints[0]}</Text>
          ) : null}
        </>
      );
    }

    return <Text style={textStyle}>Raise your hand into the frame 👋</Text>;
  };

  const cameraPanel = (
    <View style={styles.cameraDock}>
      <HandCamera
        onHand={input.onHand}
        size={332}
        highlight={cameraHighlight}
        debug={showDebug}
      >
        <View style={styles.cameraStatus}>{renderStatus(false)}</View>
      </HandCamera>
      {showDebug ? (
        <DebugOverlay
          scores={input.scores}
          hold={input.hold}
          waitingForRelease={input.waitingForRelease}
        />
      ) : null}
      <Text style={styles.placementTip}>
        Keep your whole hand in the frame, palm toward the camera, about an arm's length away.
      </Text>
      <Text style={styles.noCameraHint}>
        No camera? Hold the A/B/C/D key to simulate a sign.
      </Text>
    </View>
  );

  return (
    <View style={styles.root}>
      {narrow ? (
        <View style={styles.cameraBar}>
          <HandCamera
            onHand={input.onHand}
            size={150}
            highlight={cameraHighlight}
            debug={showDebug}
          />
          <View style={styles.cameraBarBody}>{renderStatus(true)}</View>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>🗺️ Sign Quest</Text>
        <Text style={styles.subtitle}>
          Make a handshape and hold it to choose what happens next.
        </Text>
        <Text style={styles.phaseLegend}>
          Pictures fade away once you've practiced a sign — then it's from memory!
        </Text>

        <View style={[styles.layout, narrow && styles.layoutNarrow]}>
          <View style={styles.main}>
            {loading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color={COLORS.coral} />
              </View>
            ) : !scene ? (
              <View style={styles.promptCard}>
                <Text style={styles.promptText}>The adventure needs a fresh start…</Text>
                <Text style={styles.hint}>Try generating a new scene below! ✨</Text>
              </View>
            ) : (
              <>
                <View style={styles.promptCard}>
                  <View style={styles.promptTop}>
                    <Text style={styles.counter}>
                      {isGenerated ? '✨ New scene' : `Scene ${step}`}
                    </Text>
                    <Text style={styles.counterHint}>Sign your answer</Text>
                  </View>
                  <Text style={styles.promptText}>{scene.prompt}</Text>
                </View>

                {celebrate ? (
                  <View style={styles.celebrate}>
                    <Text style={styles.celebrateText}>{celebrate}</Text>
                  </View>
                ) : null}

                {outcome ? (
                  <View style={styles.outcomeCard}>
                    <Text style={styles.outcomeKicker}>Outcome</Text>
                    <Text style={styles.outcomeTitle}>You chose: {outcome.intent}</Text>
                    <Text style={styles.outcomeText}>{outcome.text}</Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={backToCafe}
                      style={styles.backButton}
                    >
                      <Text style={styles.backButtonText}>Back to the cafe</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.choiceList}>
                    {CHOICE_IDS.map((id) => {
                      const choice = scene.choices.find((c) => c.id === id);
                      if (!choice) return null;
                      const accent = ACCENTS[id];
                      const isActive = activeChoice === id;
                      const darkBadge = id === 'D';
                      const tagColor = darkBadge ? COLORS.ink : accent;
                      const tagBg = darkBadge ? '#FFF3D0' : `${accent}1A`;
                      const phase = signPhase(progress.deck[id]);
                      const showPicture = phase === 1 || peeked.has(id);
                      const pictureSize = narrow
                        ? fitSign(id, 60, 56)
                        : { height: 64, width: 64 * SIGN_ASPECT[id] };

                      return (
                        <View
                          key={id}
                          style={[
                            styles.choiceCard,
                            { borderColor: isActive ? accent : COLORS.border },
                            isActive && styles.choiceCardActive,
                          ]}
                        >
                          <View style={[styles.signKey, narrow && styles.signKeyNarrow]}>
                            {showPicture ? (
                              <Image
                                source={SIGN_IMAGES[id]}
                                style={pictureSize}
                                resizeMode="contain"
                                accessibilityLabel={`ASL letter ${id} handshape`}
                              />
                            ) : (
                              <View
                                style={[styles.memoryBox, { backgroundColor: `${accent}1A` }]}
                              >
                                <Text
                                  style={[
                                    styles.memoryLetter,
                                    { color: darkBadge ? COLORS.ink : accent },
                                  ]}
                                >
                                  {id}
                                </Text>
                              </View>
                            )}
                            <View style={[styles.signPill, { backgroundColor: accent }]}>
                              <Text
                                style={[
                                  styles.signPillText,
                                  darkBadge && { color: COLORS.ink },
                                ]}
                              >
                                Sign {id}
                              </Text>
                            </View>
                            {phase === 2 && !peeked.has(id) ? (
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Show the ${id} handshape picture`}
                                onPress={() => setPeeked((prev) => new Set(prev).add(id))}
                                style={styles.peekButton}
                              >
                                <Text style={styles.peekLink}>👀 peek</Text>
                              </Pressable>
                            ) : null}
                          </View>

                          <View style={styles.choiceBody}>
                            <Text
                              style={[
                                styles.kicker,
                                { color: darkBadge ? COLORS.ink : accent },
                              ]}
                            >
                              {phase === 1 ? `✋ Sign ${id} to…` : `🧠 Sign ${id} from memory to…`}
                            </Text>

                            <Text style={styles.choiceText}>{choice.text}</Text>

                            <View style={styles.tagRow}>
                              <View style={[styles.tag, { backgroundColor: tagBg }]}>
                                <Text style={[styles.tagText, { color: tagColor }]}>
                                  {choice.intent}
                                </Text>
                              </View>
                            </View>

                            {isActive ? (
                              <>
                                <View style={styles.holdTrack}>
                                  <View
                                    style={[
                                      styles.holdFill,
                                      { width: holdWidth, backgroundColor: accent },
                                    ]}
                                  />
                                </View>
                                <Text
                                  style={[
                                    styles.holdLabel,
                                    { color: darkBadge ? COLORS.ink : accent },
                                  ]}
                                >
                                  Hold it…
                                </Text>
                              </>
                            ) : null}

                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`Choose ${id} without signing: ${choice.text}`}
                              onPress={() => choose(id)}
                              style={styles.tapLink}
                            >
                              <Text style={styles.tapLink}>or tap to choose</Text>
                            </Pressable>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </>
            )}

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              accessibilityRole="button"
              onPress={generating ? undefined : generateNewScene}
              disabled={generating}
              style={[styles.generateButton, generating && styles.generateButtonDisabled]}
            >
              {generating ? <ActivityIndicator color="#FFFFFF" /> : null}
              <Text style={styles.generateButtonText}>
                {generating ? 'Generating… ✨' : 'Generate new scene ✨'}
              </Text>
            </Pressable>

            {narrow ? (
              <Text style={styles.placementTip}>
                Keep your whole hand in the frame, palm toward the camera, about an arm's
                length away.
              </Text>
            ) : null}
          </View>

          {narrow ? null : cameraPanel}
        </View>
      </ScrollView>

      {narrow && showDebug ? (
        <DebugOverlay
          scores={input.scores}
          hold={input.hold}
          waitingForRelease={input.waitingForRelease}
        />
      ) : null}

      <XpToast amount={xpToast ? xpToast.xp : 0} visible={xpToast !== null} />
    </View>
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
  phaseLegend: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
    textAlign: 'center',
    marginBottom: 12,
  },
  cameraBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    backgroundColor: COLORS.card,
    borderBottomWidth: 2,
    borderColor: COLORS.border,
  },
  cameraBarBody: { flex: 1, gap: 6 },
  barStatusText: {
    color: COLORS.ink,
    fontSize: 14,
    fontWeight: '900',
  },
  barStatusHint: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  barHoldTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: COLORS.track,
    overflow: 'hidden',
  },
  layout: {
    width: '100%',
    maxWidth: 1040,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  layoutNarrow: { flexDirection: 'column', alignItems: 'stretch' },
  main: { flex: 1, gap: 14 },
  loadingBox: { paddingVertical: 48, alignItems: 'center' },
  promptCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 3,
    borderColor: COLORS.border,
    shadowColor: COLORS.ink,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  promptTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  counter: {
    backgroundColor: COLORS.yellow,
    color: COLORS.ink,
    fontSize: 13,
    fontWeight: '900',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  counterHint: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.muted,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  promptText: { fontSize: 19, lineHeight: 27, fontWeight: '700', color: COLORS.ink },
  hint: { fontSize: 14, fontWeight: '700', color: COLORS.muted, marginTop: 10 },
  celebrate: {
    backgroundColor: '#E9FBF8',
    borderWidth: 3,
    borderColor: COLORS.green,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  celebrateText: { fontSize: 16, fontWeight: '900', color: COLORS.ink },
  choiceList: { gap: 12 },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 3,
    padding: 16,
    shadowColor: COLORS.ink,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  choiceCardActive: { backgroundColor: '#FFFDF6', shadowOpacity: 0.2, elevation: 6 },
  signKey: { alignItems: 'center', gap: 8, width: 88 },
  signKeyNarrow: { width: 72 },
  memoryBox: {
    height: 64,
    width: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memoryLetter: { fontSize: 34, fontWeight: '900' },
  peekButton: { alignItems: 'center', paddingVertical: 2, paddingHorizontal: 4 },
  peekLink: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.muted,
    textDecorationLine: 'underline',
  },
  signPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  signPillText: { fontSize: 12, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.4 },
  choiceBody: { flex: 1, gap: 8 },
  kicker: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  choiceText: { fontSize: 16, lineHeight: 23, fontWeight: '700', color: COLORS.ink },
  tagRow: { flexDirection: 'row' },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  tagText: { fontSize: 11, fontWeight: '900', letterSpacing: 0.5, textTransform: 'uppercase' },
  holdTrack: {
    height: 12,
    borderRadius: 999,
    backgroundColor: COLORS.track,
    overflow: 'hidden',
  },
  holdFill: { height: 12, borderRadius: 999 },
  holdLabel: { fontSize: 12, fontWeight: '900' },
  tapLink: {
    alignSelf: 'flex-end',
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
    textDecorationLine: 'underline',
  },
  outcomeCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: COLORS.green,
    padding: 20,
    gap: 10,
    shadowColor: COLORS.ink,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  outcomeKicker: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: COLORS.green,
  },
  outcomeTitle: { fontSize: 20, fontWeight: '900', color: COLORS.ink },
  outcomeText: { fontSize: 16, lineHeight: 23, fontWeight: '600', color: COLORS.muted },
  backButton: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: COLORS.green,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  backButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  generateButton: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    backgroundColor: COLORS.blue,
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  generateButtonDisabled: { opacity: 0.6 },
  generateButtonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  error: { color: COLORS.coral, fontWeight: '800', textAlign: 'center' },
  cameraDock: {
    width: 360,
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: COLORS.border,
    padding: 14,
    shadowColor: COLORS.ink,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  cameraStatus: {
    alignSelf: 'stretch',
    margin: 10,
    marginTop: 'auto',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(43,45,66,0.78)',
    gap: 6,
  },
  cameraStatusText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center',
  },
  cameraStatusHint: {
    color: '#FFE8A3',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  cameraHoldTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.3)',
    overflow: 'hidden',
  },
  cameraHoldFill: {
    height: 8,
    borderRadius: 999,
  },
  placementTip: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
    textAlign: 'center',
  },
  noCameraHint: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
    textAlign: 'center',
  },
});
