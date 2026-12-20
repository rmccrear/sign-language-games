import {
  CHOICE_IDS,
  holdCue,
  signPhase,
  validateScene,
  type SignLetter,
  type StoryChoiceId,
} from '@sign-language-games/shared';
import {
  STORY_PARTS,
  advance,
  endingOf,
  getWorld,
  isWorldId,
  nextPlot,
  partOfBeat,
  planTurn,
  readyScene,
  recap,
  startChatty,
  type ChattyScene,
  type ChattyState,
  type StoryPart,
  type WorldId,
} from '@sign-language-games/shared/chatty';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { ChattyChoiceCard } from '../src/chatty/ChattyChoiceCard';
import { ChattyPicker } from '../src/chatty/ChattyPicker';
import { loadChatty, saveChatty, type SavedChatty } from '../src/chatty/chattyStore';
import { DebugOverlay } from '../src/hand/DebugOverlay';
import { HandCamera } from '../src/hand/HandCamera';
import { motionCue, motionTrail } from '../src/hand/motionCue';
import { useSignInput } from '../src/hand/useSignInput';
import { API_URL } from '../src/lib/api';
import { SignImage } from '../src/lib/SignImage';
import { fitSign } from '../src/lib/signImages';
import { useProgress } from '../src/progress/ProgressProvider';
import XpToast from '../src/progress/XpToast';

const XP_PER_CHOICE = 15;
/** A choice moves the story on, so it should be deliberate. */
const HOLD_MS = 1500;
/** Each new scene starts with time to read: signs are hidden and signing is off. */
const READ_SECONDS = 5;
/** The model has this long to write a scene before we fall back to our own wording. */
const TURN_TIMEOUT_MS = 14000;
/** The result of the last choice stays on screen at least this long. */
const TURN_MIN_MS = 2200;
const XP_TOAST_MS = 2200;
/** Facing the camera matters most: a fist that leans toward or away from it is often misread. */
const PLACEMENT_TIP =
  "Keep your whole hand in the frame, about an arm's length away. Face your palm straight at the camera and don't angle it away.";
/** Below this width the gesture box is a bar pinned above the story; above it, a floating box. */
const NARROW_WIDTH = 760;
/** Width of the floating gesture box, and the gap between it and the story. */
const BOX_WIDTH = 360;
const BOX_GAP = 20;
/** Camera widths (the frame is 4:3). The floating one shrinks on short windows, never below the minimum. */
const CAMERA_WIDE = 332;
const CAMERA_WIDE_MIN = 220;
const CAMERA_NARROW = 150;
/** Height of the floating box that is not camera: padding, border, status and tips. */
const BOX_CHROME_HEIGHT = 200;
/** Kept clear at the bottom right for the Feedback button. */
const FEEDBACK_CLEARANCE = 76;

const CHOICE_CANDIDATES: readonly StoryChoiceId[] = CHOICE_IDS;
const ENDING_CANDIDATES: readonly StoryChoiceId[] = ['A'];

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

const PART_LABELS: Record<StoryPart, string> = {
  beginning: 'A new tale',
  middle: 'The plot thickens',
  end: 'The big finish',
};

function isChoiceId(value: string): value is StoryChoiceId {
  return value === 'A' || value === 'B' || value === 'C' || value === 'D';
}

function startSaved(world: WorldId, part: StoryPart): SavedChatty {
  const saved: SavedChatty = { state: startChatty(world, part), scene: null };
  saveChatty(saved);
  return saved;
}

/** Chatty Stories: pick a world, then play a story written as you go. */
export default function Chatty() {
  const router = useRouter();
  // On a direct page load the router attaches in a parent's effect, after this
  // page's effects: only change the URL from the render after that.
  const [routerReady, setRouterReady] = useState(false);
  useEffect(() => setRouterReady(true), []);
  const params = useLocalSearchParams<{ world?: string; part?: string }>();

  // Chosen once, on the first render: a saved game beats a link that names a part.
  const [game, setGame] = useState<SavedChatty | null>(() => {
    const { world, part } = params;
    if (!isWorldId(world)) return null;
    const saved = loadChatty(world);
    if (saved) return part === undefined ? saved : null;
    const start: StoryPart = STORY_PARTS.includes(part as StoryPart)
      ? (part as StoryPart)
      : 'beginning';
    return startSaved(world, start);
  });

  // Keep the address shareable: name the world in play, or neither param for the picker.
  useEffect(() => {
    if (!routerReady) return;
    const target = game ? game.state.world : undefined;
    if (params.world === target && params.part === undefined) return;
    router.setParams({ world: target, part: undefined });
  }, [routerReady, params.world, params.part, game, router]);

  if (!game) {
    return (
      <ChattyPicker
        saved={{
          fantasy: loadChatty('fantasy')?.state ?? null,
          space: loadChatty('space')?.state ?? null,
        }}
        onContinue={(world) => {
          const saved = loadChatty(world);
          if (saved) setGame(saved);
        }}
        onStart={(world, part) => setGame(startSaved(world, part))}
      />
    );
  }

  return (
    <ChattyPlayer
      key={`${game.state.world}-${game.state.seed}`}
      initial={game}
      onLeave={() => setGame(null)}
    />
  );
}

type ChattyPlayerProps = { initial: SavedChatty; onLeave: () => void };

function ChattyPlayer({ initial, onLeave }: ChattyPlayerProps) {
  const { dispatch, progress } = useProgress();
  const { width } = useWindowDimensions();
  const narrow = width < NARROW_WIDTH;
  const [rootHeight, setRootHeight] = useState(0);

  const { debug } = useLocalSearchParams<{ debug?: string }>();
  const showDebug = debug === '1';

  const [state, setState] = useState<ChattyState>(initial.state);
  const [scene, setScene] = useState<ChattyScene | null>(initial.scene);
  const [readSecondsLeft, setReadSecondsLeft] = useState(0);
  const [peeked, setPeeked] = useState<ReadonlySet<StoryChoiceId>>(new Set());
  const [xpToast, setXpToast] = useState<{ id: number; xp: number } | null>(null);

  const ending = endingOf(state);
  const reading = readSecondsLeft > 0;
  /** Between scenes: nothing on screen should ask for a hand. */
  const waiting = scene === null && ending === null;

  /** Bumped whenever a turn is requested, so a late reply cannot replace the current scene. */
  const requestRef = useRef(0);
  /** Blocks a second confirm before React re-renders with the new state. */
  const choosingRef = useRef(false);
  const storyScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);

  // The confirm handler is created after `useSignInput` (it needs `input.reset`),
  // so we route the callback through a ref to avoid a cycle.
  const confirmRef = useRef<(letter: SignLetter) => void>(() => {});

  const input = useSignInput({
    mode: 'choose',
    enabled: ending ? true : scene !== null && !reading,
    // A look-alike (e.g. S when A is a choice) is a hint, never an answer.
    exactOnly: true,
    candidates: ending ? ENDING_CANDIDATES : CHOICE_CANDIDATES,
    holdMs: HOLD_MS,
    onConfirm: (letter) => {
      confirmRef.current(letter);
    },
  });

  const world = getWorld(state.world);
  const place = world.places.find((p) => p.id === state.place) ?? world.places[0]!;
  const placeName = place.name.charAt(0).toUpperCase() + place.name.slice(1);
  const recapText = state.turn === 0 ? recap(state) : '';

  const trailParts: string[] = [`${place.emoji} ${placeName}`];
  if (!ending) trailParts.push(PART_LABELS[partOfBeat(state.beat)]);
  if (state.met.length > 0) {
    trailParts.push(`💬 ${state.met.length} friend${state.met.length === 1 ? '' : 's'} met`);
  }
  const trail = trailParts.join(' · ');

  // The floating box must fit between the top of the screen and the Feedback button.
  const roomForCamera = rootHeight - BOX_GAP - FEEDBACK_CLEARANCE - BOX_CHROME_HEIGHT;
  const cameraSize = narrow
    ? CAMERA_NARROW
    : rootHeight === 0
      ? CAMERA_WIDE
      : Math.round(Math.min(CAMERA_WIDE, Math.max(CAMERA_WIDE_MIN, (roomForCamera * 4) / 3)));
  // Lines the floating box up with the right edge of the centred story column.
  const boxRight = Math.max(BOX_GAP, (width - 1040) / 2);

  // The saved game always matches what is on screen.
  useEffect(() => {
    saveChatty({ state, scene });
  }, [state, scene]);

  // Asks the model to write the next scene; any failure falls back to our own
  // wording, so the story never stalls and no error is shown.
  useEffect(() => {
    if (scene !== null || ending !== null) return;
    let cancelled = false;
    let showTimer: ReturnType<typeof setTimeout> | undefined;
    requestRef.current += 1;
    const request = requestRef.current;
    const controller = new AbortController();
    const timeoutTimer = setTimeout(() => controller.abort(), TURN_TIMEOUT_MS);
    const startedAt = Date.now();

    const show = (next: ChattyScene): void => {
      // The last choice's result stays up for a moment before the new scene.
      const wait = state.last ? Math.max(0, TURN_MIN_MS - (Date.now() - startedAt)) : 0;
      showTimer = setTimeout(() => {
        if (!cancelled && request === requestRef.current) setScene(next);
      }, wait);
    };

    void (async () => {
      let next: ChattyScene;
      try {
        const res = await fetch(`${API_URL}/chatty/turn`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`API /chatty/turn failed: ${res.status}`);
        const data = (await res.json()) as { scene: ChattyScene };
        if (!validateScene(data.scene).ok) throw new Error('The scene failed validation.');
        next = data.scene;
      } catch {
        if (cancelled || request !== requestRef.current) return;
        next = readyScene(planTurn(state));
      }
      show(next);
    })();

    return () => {
      cancelled = true;
      clearTimeout(timeoutTimer);
      if (showTimer !== undefined) clearTimeout(showTimer);
      controller.abort();
    };
  }, [state, scene === null]);

  // A new scene: back to the top, fresh peeks and time to read.
  useEffect(() => {
    if (!scene) return;
    setPeeked(new Set());
    setReadSecondsLeft(READ_SECONDS);
    storyScrollRef.current?.scrollTo({ y: 0, animated: false });
    const timer = setInterval(() => {
      setReadSecondsLeft((left) => {
        if (left <= 1) {
          clearInterval(timer);
          return 0;
        }
        return left - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [scene]);

  useEffect(() => {
    if (!xpToast) return;
    const timer = setTimeout(() => setXpToast(null), XP_TOAST_MS);
    return () => clearTimeout(timer);
  }, [xpToast]);

  // A confirm or tap can fire again before React re-renders with the new state.
  useEffect(() => {
    choosingRef.current = false;
  }, [state, scene]);

  const choose = useCallback(
    (id: StoryChoiceId) => {
      if (choosingRef.current || !scene || reading || ending) return;
      const choice = scene.choices.find((c) => c.id === id);
      if (!choice) return;
      choosingRef.current = true;
      dispatch({ type: 'story-choice', sceneId: scene.id, letter: id });
      setXpToast({ id: Date.now(), xp: XP_PER_CHOICE });
      // The hand that confirmed is usually still held: wait for a release so
      // we do not instantly confirm the next scene's choice too.
      input.reset({ requireRelease: true });
      const next = advance(state, scene, id);
      setState(next);
      setScene(null);
      const nextEnding = endingOf(next);
      if (nextEnding) dispatch({ type: 'ending-reached', sceneId: nextEnding.id });
    },
    [scene, reading, ending, state, dispatch, input],
  );

  const keepGoing = useCallback(() => {
    if (choosingRef.current) return;
    choosingRef.current = true;
    setState(nextPlot(state));
    setScene(null);
    input.reset({ requireRelease: true });
  }, [state, input]);

  const handleConfirm = useCallback(
    (letter: SignLetter) => {
      if (!isChoiceId(letter)) return;
      if (ending) keepGoing();
      else choose(letter);
    },
    [ending, keepGoing, choose],
  );

  useEffect(() => {
    confirmRef.current = handleConfirm;
  }, [handleConfirm]);

  const activeLetter = input.current.letter ?? null;
  const activeChoice = activeLetter && isChoiceId(activeLetter) ? activeLetter : null;
  const holdProgress = Math.min(1, Math.max(0, input.hold.progress));
  const holdWidth = `${Math.round(holdProgress * 100)}%` as `${number}%`;
  const handSeen = input.current.score > 0;

  const cameraHighlight: 'none' | 'good' | 'bad' = activeLetter
    ? 'good'
    : handSeen
      ? 'bad'
      : 'none';

  /** The one status message, shown beside the camera (narrow) or under it (wide). */
  const renderStatus = () => {
    const textStyle = [styles.barStatusText, !narrow && styles.statusCentered];
    const hintStyle = [styles.barStatusHint, !narrow && styles.statusCentered];

    if (waiting) {
      return <Text style={textStyle}>✋ Rest your hand — the story is being written…</Text>;
    }
    if (reading) {
      return <Text style={textStyle}>{`📖 Read first — sign in ${readSecondsLeft}…`}</Text>;
    }
    if (input.waitingForRelease) {
      return <Text style={textStyle}>Drop your hand to sign the next choice ✋</Text>;
    }
    if (input.motion) {
      return <Text style={textStyle}>{motionCue(input.motion)}</Text>;
    }
    if (activeLetter) {
      const accent = isChoiceId(activeLetter) ? ACCENTS[activeLetter] : COLORS.blue;
      return (
        <>
          <Text style={textStyle}>
            {`${activeLetter}: ${holdCue(holdProgress) ?? 'Good, hold it there…'}`}
          </Text>
          <View
            style={styles.barHoldTrack}
            role="progressbar"
            aria-label={`Holding ${activeLetter}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(holdProgress * 100)}
          >
            <View
              style={[styles.cameraHoldFill, { width: holdWidth, backgroundColor: accent }]}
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
    return (
      <Text style={textStyle}>
        {ending ? 'Sign A to keep exploring ✋' : 'Raise your hand into the frame 👋'}
      </Text>
    );
  };

  return (
    <View style={styles.root} onLayout={(e) => setRootHeight(e.nativeEvent.layout.height)}>
      {/*
        One gesture box for every width, always at this place in the tree, so the
        camera never restarts: a bar pinned above the story when narrow, a box
        floating beside it when wide. Neither scrolls with the story.
      */}
      <View
        role="region"
        aria-label="Your camera and sign status"
        style={narrow ? styles.cameraBar : [styles.cameraFloat, { right: boxRight }]}
      >
        <HandCamera
          onHand={input.onHand}
          size={cameraSize}
          highlight={cameraHighlight}
          debug={showDebug}
          idle={reading || waiting}
          trail={motionTrail(input.motion)}
        />
        <View style={narrow ? styles.cameraBarBody : styles.cameraFloatBody}>
          {renderStatus()}
        </View>
        {!narrow && showDebug ? (
          <DebugOverlay
            scores={input.scores}
            hold={input.hold}
            waitingForRelease={input.waitingForRelease}
          />
        ) : null}
        {narrow ? null : (
          <>
            <Text style={[styles.placementTip, waiting && styles.signHidden]}>
              {PLACEMENT_TIP}
            </Text>
            <Text style={[styles.noCameraHint, waiting && styles.signHidden]}>
              No camera? Hold a letter key (like A) to simulate a sign.
            </Text>
          </>
        )}
      </View>

      <ScrollView
        ref={storyScrollRef}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.column, !narrow && styles.columnWide]}>
          <Text style={styles.title}>💬 Chatty Stories</Text>
          <View style={styles.genreBar}>
            <Text style={styles.genreName}>{`${world.emoji} ${world.title}`}</Text>
            <Pressable accessibilityRole="button" onPress={onLeave} style={styles.changeStory}>
              <Text style={styles.changeStoryText}>Change story</Text>
            </Pressable>
          </View>
          <Text style={styles.subtitle}>{trail}</Text>

          <View style={styles.main}>
            {recapText !== '' ? (
              <View style={styles.promptCard}>
                <Text style={styles.cardTitle}>The story so far</Text>
                <Text style={styles.recapText}>{recapText}</Text>
              </View>
            ) : null}
            {ending ? (
              <>
                <View style={styles.outcomeCard}>
                  <Text style={styles.outcomeKicker}>{`🏁 The end of "${ending.title}"`}</Text>
                  {state.last ? (
                    <Text style={styles.outcomeText}>{state.last.result}</Text>
                  ) : null}
                  <Text style={styles.outcomeTitle}>{ending.text}</Text>
                  <View style={styles.endingRow}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={keepGoing}
                      style={styles.backButton}
                    >
                      <Text style={styles.backButtonText}>Sign A or tap to keep exploring</Text>
                    </Pressable>
                    <SignImage letter="A" {...fitSign('A', 56, 64)} />
                  </View>
                </View>
                {state.facts.length > 0 ? (
                  <View style={styles.promptCard}>
                    <Text style={styles.cardTitle}>What this world remembers</Text>
                    {state.facts.map((fact) => (
                      <Text key={fact} style={styles.factBullet}>{`• ${fact}`}</Text>
                    ))}
                  </View>
                ) : null}
              </>
            ) : waiting ? (
              state.last ? (
                <View style={styles.outcomeCard}>
                  <Text style={styles.outcomeKicker}>You chose</Text>
                  <Text style={styles.outcomeTitle}>{state.last.choice}</Text>
                  <Text style={styles.outcomeText}>{state.last.result}</Text>
                  <Text style={styles.outcomeText}>What happens next? ✨</Text>
                  <ActivityIndicator color={COLORS.coral} />
                </View>
              ) : (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="large" color={COLORS.coral} />
                  <Text style={styles.hint}>Writing your first scene… ✨</Text>
                </View>
              )
            ) : scene ? (
              <>
                {state.last ? (
                  <View style={styles.lastCard}>
                    <Text style={styles.lastKicker}>You chose</Text>
                    <Text style={styles.lastChoice}>{state.last.choice}</Text>
                    <Text style={styles.lastResult}>{state.last.result}</Text>
                  </View>
                ) : null}

                <View style={styles.promptCard}>
                  <View style={styles.promptTop}>
                    <Text style={styles.counter}>
                      {scene.source === 'live'
                        ? `✨ Scene ${state.turn + 1}`
                        : `Scene ${state.turn + 1}`}
                    </Text>
                    <Text style={styles.counterHint}>
                      {reading ? `📖 Read first… ${readSecondsLeft}` : 'Sign your answer'}
                    </Text>
                  </View>
                  <Text style={styles.promptText}>{scene.prompt}</Text>
                </View>

                <View style={styles.choiceList}>
                  {CHOICE_IDS.map((id) => {
                    const choice = scene.choices.find((c) => c.id === id);
                    if (!choice) return null;
                    return (
                      <ChattyChoiceCard
                        key={id}
                        choice={choice}
                        phase={signPhase(progress.deck[id])}
                        peeked={peeked.has(id)}
                        onPeek={() => setPeeked((prev) => new Set(prev).add(id))}
                        reading={reading}
                        active={activeChoice === id}
                        holdProgress={holdProgress}
                        narrow={narrow}
                        onChoose={() => choose(id)}
                      />
                    );
                  })}
                </View>
              </>
            ) : null}

            {narrow ? (
              <Text style={[styles.placementTip, waiting && styles.signHidden]}>
                {PLACEMENT_TIP}
              </Text>
            ) : null}
          </View>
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
  column: { width: '100%', maxWidth: 1040, alignItems: 'center' },
  // Leaves the right-hand side free for the floating gesture box.
  columnWide: { paddingRight: BOX_WIDTH + BOX_GAP },
  title: { fontSize: 30, fontWeight: '900', color: COLORS.ink, marginTop: 8 },
  subtitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.muted,
    marginTop: 4,
    marginBottom: 18,
    textAlign: 'center',
  },
  genreBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 4,
  },
  genreName: { fontSize: 15, fontWeight: '900', color: COLORS.ink },
  changeStory: { paddingVertical: 6, paddingHorizontal: 4 },
  changeStoryText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.blue,
    textDecorationLine: 'underline',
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
  cameraFloat: {
    position: 'absolute',
    top: BOX_GAP,
    zIndex: 5,
    width: BOX_WIDTH,
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: COLORS.border,
    padding: 14,
    shadowColor: COLORS.ink,
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  // A fixed minimum height, so the box does not jump as the message changes.
  cameraFloatBody: { alignSelf: 'stretch', minHeight: 48, justifyContent: 'center', gap: 6 },
  statusCentered: { textAlign: 'center' },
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
    height: 12,
    borderRadius: 999,
    backgroundColor: COLORS.track,
    overflow: 'hidden',
  },
  cameraHoldFill: {
    height: 12,
    borderRadius: 999,
  },
  main: { alignSelf: 'stretch', gap: 14 },
  loadingBox: { paddingVertical: 48, alignItems: 'center', gap: 10 },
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
  cardTitle: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: COLORS.muted,
  },
  recapText: { fontSize: 16, lineHeight: 23, fontWeight: '700', color: COLORS.ink, marginTop: 8 },
  factBullet: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: COLORS.muted, marginTop: 6 },
  lastCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.border,
    padding: 14,
    gap: 4,
  },
  lastKicker: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: COLORS.muted,
  },
  lastChoice: { fontSize: 15, fontWeight: '900', color: COLORS.ink },
  lastResult: { fontSize: 13, lineHeight: 19, fontWeight: '600', color: COLORS.muted },
  choiceList: { gap: 12 },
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
  endingRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  backButton: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: COLORS.green,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  backButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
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
  signHidden: { opacity: 0 },
});
