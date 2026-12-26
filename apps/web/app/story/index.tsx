import {
  CHOICE_IDS,
  LETTER_PACKS,
  MAX_SEEN_OPTIONS,
  SIGN_LETTERS,
  SPELLING_END_ID,
  genreEndingIds,
  getGenre,
  getScene,
  getSpellingStory,
  holdCue,
  newSpellingLetters,
  parseStoryLink,
  signPhase,
  spellExpected,
  spellStart,
  spellStep,
  spellUndo,
  spellEarns,
  spellingChapter,
  spellingLetters,
  splitCue,
  type ContextGrade,
  type GenreId,
  type SignLetter,
  type SpellState,
  type SpellingGenreId,
  type StoryChoice,
  type StoryChoiceId,
  type StoryLink,
  type StoryMode,
  type StoryScene,
  type StorySoFar,
} from '@sign-language-games/shared';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { DebugOverlay } from '../../src/hand/DebugOverlay';
import { copy } from '../../src/copy/en';
import { HandCamera } from '../../src/hand/HandCamera';
import { motionCue, motionTrail } from '../../src/hand/motionCue';
import { useSignInput } from '../../src/hand/useSignInput';
import { postJSON } from '../../src/lib/api';
import { PageScroll, type PageScrollHandle } from '../../src/nav/PageScroll';
import { SignImage } from '../../src/lib/SignImage';
import { SIGN_ASPECT, fitSign } from '../../src/lib/signImages';
import { useProgress } from '../../src/progress/ProgressProvider';
import XpToast from '../../src/progress/XpToast';
import { LetterBurst, type Burst } from '../../src/spell/LetterBurst';
import { SpellHint } from '../../src/spell/SpellHint';
import { SpellWord, type SpellWordProps } from '../../src/spell/SpellWord';
import { GenrePicker } from '../../src/story/GenrePicker';
import { loadGenre, saveGenre } from '../../src/story/genreStore';
import { StoryBreak } from '../../src/story/StoryBreak';
import { Button } from '../../src/ui/Button';
import { Tappable } from '../../src/ui/Tappable';
import {
  colors,
  eyebrowStyle,
  fontSize,
  fontWeight,
  layout,
  lineHeight,
  linkStyle,
  radius,
  shadow,
  space,
} from '../../src/ui/theme';

const XP_PER_CHOICE = 15;
/** Longer than practice (HOLD_MS): a choice moves the story on, so it should be deliberate. */
const STORY_HOLD_MS = 1500;
/** Spelling takes several signs per choice, so each one is held for less. */
const SPELL_HOLD_MS = 750;
/** Facing the camera matters most: a fist that leans toward or away from it is often misread. Sideways tilt is fine. */
const PLACEMENT_TIP = copy.story.placementTip;
/** Each new scene starts with time to read: signs are hidden and signing is off. */
const READ_SECONDS = 5;
/** Spelling Stories: the pause that shows a new branch has started. */
const BREAK_MS = 3000;
/** Spelling Stories have more on screen to read: the scene and four words. */
const SPELL_READ_SECONDS = 8;
/** Below this width the gesture box is a bar pinned above the story; above it, a floating box. */
const NARROW_WIDTH = 760;
/** Width of the floating gesture box, and the gap between it and the story. */
const BOX_WIDTH = 360;
const BOX_GAP = 20;
/** Camera widths (the frame is 4:3). The floating one shrinks on short windows, never below the minimum. */
const CAMERA_WIDE = 332;
const CAMERA_WIDE_MIN = 220;
const CAMERA_NARROW = 150;
/** The phone camera while the hint covers the bar: small, but the hand stays in view. */
const CAMERA_MINI = 84;
/** The phone camera bar with the hint closed: a 4:3 camera, 10 px padding, 2 px border. */
const CLOSED_BAR_HEIGHT = (CAMERA_NARROW * 3) / 4 + 2 * 10 + 2;
/** The one-letter picture in the side of the phone hint. */
const BAR_PICTURE = 56;
/** Height of the floating box that is not camera: padding, border, status and tips. */
const BOX_CHROME_HEIGHT = 200;
/** How long the hint's words show before the picture appears, if the letter is still not signed. */
const PICTURE_AFTER_MS = 8000;
const PICTURE_TICK_MS = 250;

/** True when the hand in view is one of the letters the player may sign next. */
function activeLetterOf(letter: string | null | undefined, expected: readonly string[]): boolean {
  return letter != null && expected.includes(letter);
}
/** The part of BOX_CHROME_HEIGHT that is not the status: padding, border, gaps and the two tips. */
const BOX_FIXED_CHROME = 114;
/** Below this height the story uses small cards, so all four choices fit on the screen. */
const COMPACT_HEIGHT = 1000;
/** Empty space at the end of the story: the page padding and the gap before the help text. */
const SCROLL_END = 56;

type GenerateResponse = { scene: StoryScene };

/** The four choices: a bright fill for borders and bars, its tint, and a text step that reads on white. */
const ACCENTS: Record<StoryChoiceId, string> = {
  A: colors.coral,
  B: colors.teal,
  C: colors.blue,
  D: colors.yellow,
};
const ACCENT_TEXT: Record<StoryChoiceId, string> = {
  A: colors.coralDeep,
  B: colors.tealDeep,
  C: colors.blueDeep,
  D: colors.ink,
};
const ACCENT_TINT: Record<StoryChoiceId, string> = {
  A: colors.coralTint,
  B: colors.tealTint,
  C: colors.blueTint,
  D: colors.yellowTint,
};

function isChoiceId(value: string): value is StoryChoiceId {
  return value === 'A' || value === 'B' || value === 'C' || value === 'D';
}

function isSignLetter(value: string): value is SignLetter {
  return (SIGN_LETTERS as readonly string[]).includes(value);
}

/** A link that names a genre: what the player is actually playing. */
type PlayedLink =
  | { mode: 'letters'; genre: GenreId }
  | { mode: 'spelling'; genre: SpellingGenreId };

/** Sign Stories: pick a genre (the last one is remembered), then play its story. */
export default function Story() {
  const { progress } = useProgress();
  const router = useRouter();
  // On a direct page load the router attaches in a parent's effect, after this
  // page's effects: only change the URL from the render after that.
  const [routerReady, setRouterReady] = useState(false);
  useEffect(() => setRouterReady(true), []);
  const params = useLocalSearchParams<{ mode?: string; genre?: string; story?: string }>();
  const link = parseStoryLink(params);
  const [remembered] = useState(() => loadGenre());
  const hasUrl =
    params.mode !== undefined || params.genre !== undefined || params.story !== undefined;
  // The URL is the state: a plain /story falls back to the remembered letters genre.
  const effective: StoryLink | null = hasUrl
    ? link
    : remembered
      ? { mode: 'letters', genre: remembered }
      : null;
  const playable: PlayedLink | null = (() => {
    if (!effective || effective.genre === null) return null;
    if (effective.mode === 'letters') return { mode: 'letters', genre: effective.genre };
    return { mode: 'spelling', genre: effective.genre };
  })();

  const urlMode = params.mode;
  const urlStory = params.story;
  const playedMode = playable ? playable.mode : null;
  const playedGenre = playable ? playable.genre : null;

  // Keep the address bar shareable: always name the mode, and drop the old `story` param.
  useEffect(() => {
    if (!routerReady) return;
    const lacksMode = urlMode === undefined;
    const legacy = urlStory !== undefined;
    if (!lacksMode && !legacy) return;
    const genre = playedGenre;
    if (genre === null && !legacy) return;
    router.setParams({
      mode: playedMode ?? link.mode,
      genre: genre ?? undefined,
      story: undefined,
    });
  }, [routerReady, urlMode, urlStory, playedMode, playedGenre, link.mode, router]);

  // A letters genre opened from a link is remembered for next time.
  useEffect(() => {
    if (playedMode === 'letters' && playedGenre !== null) saveGenre(playedGenre as GenreId);
  }, [playedMode, playedGenre]);

  if (!playable) {
    const mode: StoryMode = effective ? effective.mode : link.mode;
    return (
      <>
        <StoryHeader mode={mode} />
        <GenrePicker
          mode={mode}
          endings={progress.endings}
          onPick={(id: GenreId | SpellingGenreId) => {
            if (mode === 'letters') saveGenre(id as GenreId);
            router.setParams({ mode, genre: id, story: undefined });
          }}
          onMode={(next) => router.setParams({ mode: next, genre: undefined, story: undefined })}
        />
      </>
    );
  }
  return (
    <>
      <StoryHeader mode={playable.mode} />
      <StoryPlayer
        key={`${playable.mode}-${playable.genre}`}
        link={playable}
        onChangeStory={() =>
          router.setParams({ mode: playable.mode, genre: undefined, story: undefined })
        }
      />
    </>
  );
}

/** The page header names the mode, so the page itself does not need a title. */
function StoryHeader({ mode }: { mode: StoryMode }) {
  return (
    <Stack.Screen
      options={{ title: mode === 'spelling' ? copy.story.headerSpelling : copy.story.headerLetters }}
    />
  );
}

type StoryPlayerProps = { link: PlayedLink; onChangeStory: () => void };

function StoryPlayer({ link, onChangeStory }: StoryPlayerProps) {
  const spellMode = link.mode === 'spelling';
  const story = link.mode === 'spelling' ? getSpellingStory(link.genre) : getGenre(link.genre);
  const { introSceneId } = story;
  const endingIds =
    link.mode === 'spelling' ? getSpellingStory(link.genre).endingIds : genreEndingIds(link.genre);
  const lettersGenre = link.mode === 'letters' ? link.genre : null;
  const { width } = useWindowDimensions();
  const narrow = width < NARROW_WIDTH;
  const [rootHeight, setRootHeight] = useState(0);
  /** Height of the status under the floating camera, measured. */
  const [boxBodyHeight, setBoxBodyHeight] = useState(0);
  const compact = narrow || rootHeight < COMPACT_HEIGHT;
  /** Height of everything after the choices, which is not worth a "more below" pill. */
  const [extrasHeight, setExtrasHeight] = useState(0);

  const { debug } = useLocalSearchParams<{ debug?: string }>();
  const showDebug = debug === '1';

  const [sceneId, setSceneId] = useState<string>(introSceneId);
  const [scene, setScene] = useState<StoryScene | null>(null);
  const [isGenerated, setIsGenerated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  // Set while the next scene is being written (or failed to load): the turn it follows on from.
  const [continuing, setContinuing] = useState<StorySoFar['previous'] | null>(null);
  const [xpToast, setXpToast] = useState<{ id: number; xp: number } | null>(null);
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const [peeked, setPeeked] = useState<ReadonlySet<StoryChoiceId>>(new Set());
  const [spell, setSpell] = useState<SpellState | null>(null);
  const [burst, setBurst] = useState<Burst | null>(null);
  const [coach, setCoach] = useState<string | null>(null);
  const [ended, setEnded] = useState<string | null>(null);
  const [spelled, setSpelled] = useState<string[]>([]);
  const [hintOpen, setHintOpen] = useState(false);
  /** The handshape picture was shown in the hint for the current letter (a peek). */
  const [pictureShown, setPictureShown] = useState(false);
  /** Phone camera bar height with the hint closed; the open hint keeps it. */
  const [barHeight, setBarHeight] = useState(0);
  /** An undo just happened: the hand must drop before the letter is signed again. */
  const [justUndone, setJustUndone] = useState(false);
  const [readSecondsLeft, setReadSecondsLeft] = useState(
    spellMode ? SPELL_READ_SECONDS : READ_SECONDS,
  );
  // Set while a spelled choice pauses the story before the next scene appears.
  const [storyBreak, setStoryBreak] = useState<{
    word: string;
    text: string;
    nextSceneId: string;
  } | null>(null);
  const reading = readSecondsLeft > 0;
  /** Between scenes or after the end: nothing on screen should ask for a hand. */
  const resting = storyBreak !== null || ended !== null;

  /** Every option shown lately, so a generated scene never offers one again. */
  const seenRef = useRef<StorySoFar['seen']>([]);
  /** Bumped whenever the story moves, so a late response cannot replace the current scene. */
  const requestRef = useRef(0);
  /** Scrolls the story back to the top whenever the story moves on. */
  const storyScrollRef = useRef<PageScrollHandle>(null);

  const { dispatch, progress } = useProgress();

  // The confirm handler is created after `useSignInput` (it needs `input.reset`),
  // so we route the callback through a ref to avoid a cycle.
  const confirmRef = useRef<(letter: SignLetter, grade?: ContextGrade) => void>(() => {});

  const input = useSignInput({
    mode: 'choose',
    enabled: !reading && ended === null && storyBreak === null,
    // A look-alike (e.g. S when A is a choice) is a hint, never an answer.
    exactOnly: true,
    candidates: spellMode && spell ? spellExpected(spell) : CHOICE_IDS,
    holdMs: spellMode ? SPELL_HOLD_MS : STORY_HOLD_MS,
    repeatHoldMs: spellMode ? SPELL_HOLD_MS : undefined,
    onConfirm: (letter, _holdMs, _totalMs, grade) => {
      confirmRef.current(letter, grade);
    },
  });

  // The floating box must fit on the screen.
  // A taller status (the hint, the undo button) shrinks the camera so the box still fits.
  const boxChrome = Math.max(BOX_CHROME_HEIGHT, BOX_FIXED_CHROME + boxBodyHeight);
  const roomForCamera = rootHeight - 2 * BOX_GAP - boxChrome;
  /** `mini`: the phone hint covers the bar, so the camera shrinks but stays in view. */
  const cameraSizeFor = (mini: boolean) => narrow
    ? mini
      ? CAMERA_MINI
      : CAMERA_NARROW
    : rootHeight === 0
      ? CAMERA_WIDE
      : Math.round(Math.min(CAMERA_WIDE, Math.max(CAMERA_WIDE_MIN, (roomForCamera * 4) / 3)));
  // Lines the floating box up with the right edge of the centred story column.
  const boxRight = Math.max(BOX_GAP, (width - 1040) / 2);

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
  }, [sceneId]);

  useEffect(() => {
    if (!scene) return;
    const shown = scene.choices.map(({ text }) => ({ text }));
    seenRef.current = [...seenRef.current, ...shown].slice(-MAX_SEEN_OPTIONS);
  }, [scene]);

  useEffect(() => {
    if (!scene) return;
    setStoryBreak(null);
    setReadSecondsLeft(spellMode ? SPELL_READ_SECONDS : READ_SECONDS);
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
  }, [scene, spellMode]);

  // --- spelling state follows the scene / mode ---
  useEffect(() => {
    setSpell(
      spellMode && scene ? spellStart(scene.choices.map((c) => c.word ?? '')) : null,
    );
    setCoach(null);
  }, [scene, spellMode]);

  // A new scene or a new typed letter closes the hint, so it never lingers.
  useEffect(() => {
    setHintOpen(false);
    setPictureShown(false);
  }, [scene, spell?.typed]);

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

  useEffect(() => {
    if (!coach) return;
    const timer = setTimeout(() => setCoach(null), 2500);
    return () => clearTimeout(timer);
  }, [coach]);

  // A new scene starts with its prompt: whoever chose from the bottom of the list must not miss it.
  useEffect(() => {
    storyScrollRef.current?.scrollToTop();
  }, [scene, continuing, storyBreak, ended]);

  // The spelling break: hold still, then move on to the scene it names.
  useEffect(() => {
    if (!storyBreak) return;
    const timer = setTimeout(() => {
      setStep((current) => current + 1);
      // The break card stays up until the new scene is in place (see the scene effect).
      setSceneId(storyBreak.nextSceneId);
    }, BREAK_MS);
    return () => clearTimeout(timer);
  }, [storyBreak]);

  const awardXp = useCallback((amount: number) => {
    setXpToast({ id: Date.now(), xp: amount });
  }, []);

  /** Fetches a scene with all-new options; `previous` makes it follow on from that turn. */
  const generateScene = useCallback(
    async (previous: StorySoFar['previous'] | null) => {
      if (lettersGenre === null) return;
      requestRef.current += 1;
      const request = requestRef.current;
      setGenerating(true);
      setError(null);
      try {
        const soFar: StorySoFar = {
          previous: previous ?? undefined,
          seen: seenRef.current,
        };
        const data = await postJSON<GenerateResponse>('/story/generate', {
          genre: lettersGenre,
          ...soFar,
        });
        if (request !== requestRef.current) return;
        setScene(data.scene);
        setIsGenerated(true);
        setContinuing(null);
        setCelebrate(null);
        setPeeked(new Set());
        if (previous) setStep((current) => current + 1);
        input.reset({ requireRelease: true });
      } catch (e) {
        if (request !== requestRef.current) return;
        console.warn('Story scene failed:', e);
        setError(copy.story.writerError);
      } finally {
        if (request === requestRef.current) setGenerating(false);
      }
    },
    [lettersGenre, input],
  );

  const choose = useCallback(
    (letter: StoryChoiceId) => {
      if (!scene || continuing || ended !== null || storyBreak !== null) return;
      const choice = scene.choices.find((c) => c.id === letter);
      if (!choice) return;

      setCelebrate(null);
      dispatch({ type: 'story-choice', sceneId: scene.id, letter });
      awardXp(XP_PER_CHOICE);
      // The hand that confirmed is usually still held: wait for a release so
      // we do not instantly confirm the next scene's choice too.
      input.reset({ requireRelease: true });

      const { nextSceneId } = choice;

      if (spellMode) {
        if (nextSceneId === SPELLING_END_ID) {
          dispatch({ type: 'ending-reached', sceneId: scene.id });
          setEnded(choice.text);
          return;
        }
        // The story pauses on a break card so the new branch is noticed.
        setStoryBreak({ word: choice.word ?? '', text: choice.text, nextSceneId });
        return;
      }

      // Past the bundled scenes, the story is written as it goes: looping back
      // to the opening would offer the same four options again.
      if (isGenerated || nextSceneId === introSceneId) {
        const previous = { prompt: scene.prompt, choice: choice.text };
        setContinuing(previous);
        void generateScene(previous);
        return;
      }

      // Drop any "Generate new scene" request still in flight.
      requestRef.current += 1;
      setGenerating(false);
      dispatch({ type: 'ending-reached', sceneId: nextSceneId });
      setCelebrate(copy.story.sceneComplete);
      setStep((current) => current + 1);
      setSceneId(nextSceneId);
    },
    [
      scene,
      continuing,
      ended,
      storyBreak,
      spellMode,
      isGenerated,
      introSceneId,
      dispatch,
      awardXp,
      input,
      generateScene,
    ],
  );

  const handleConfirm = useCallback(
    (letter: SignLetter, grade?: ContextGrade) => {
      if (!spellMode) {
        if (isChoiceId(letter)) choose(letter);
        return;
      }

      if (!spell || spell.done !== null) return;

      const tier: 'exact' | 'close' = grade?.tier === 'close' ? 'close' : 'exact';
      const next = spellStep(spell, letter, tier);
      // A miss (or a no-op step): nothing changes, do not disturb the word.
      if (next === spell || next.typed === spell.typed) return;

      // A letter re-signed after an undo earns nothing, so undo cannot farm XP.
      if (spellEarns(spell, next)) {
        dispatch({ type: 'sign-confirmed', letter, ms: 0, source: 'spell', exact: tier === 'exact' });
      }
      setSpell(next);
      // Celebrate the accepted letter: a burst grows out of the centre of
      // the screen (a fresh id replays it, even for the same letter twice).
      setBurst((b) => ({ id: (b?.id ?? 0) + 1, letter, tier }));

      if (tier === 'close') {
        const hint0 = grade?.hints[0];
        const hint1 = grade?.hints[1] ?? '';
        setCoach(hint0 ? `${hint0} ${hint1}`.trim() : copy.story.closeFallback);
      }

      if (next.done !== null) {
        const doneWord = next.done;
        setSpelled((prev) => [...prev, doneWord]);
        const wordRes = dispatch({
          type: 'word-spelled',
          word: doneWord,
          closeCount: next.closeCount,
        });
        const choice = scene
          ? scene.choices.find((c) => (c.word ?? '').toUpperCase() === doneWord)
          : undefined;
        if (choice) {
          // The existing path awards story XP, advances the scene and gates
          // input on a hand release.
          choose(choice.id);
        }
        // Add the word-spelled XP to the toast amount (choose already toasted
        // the story XP; this replaces it with the combined total).
        awardXp(wordRes.xpGained + (choice ? XP_PER_CHOICE : 0));
      }
    },
    [spellMode, spell, scene, choose, dispatch, awardXp],
  );

  useEffect(() => {
    confirmRef.current = handleConfirm;
  }, [handleConfirm]);

  /** Undo is possible while a word is half spelled; a finished word is a choice made. */
  const canUndo =
    spellMode && spell !== null && spell.typed.length > 0 && spell.done === null && !reading && !resting;

  /** Takes back the last letter only. Gives no XP and no progress. */
  const undoLetter = useCallback((): boolean => {
    if (!canUndo) return false;
    // The guard lives in the updater (spellUndo returns a finished or empty
    // state as is), so a Backspace in the same frame as an accepted letter
    // always undoes the latest state.
    setSpell((s) => (s ? spellUndo(s) : s));
    setCoach(null);
    setJustUndone(true);
    // A hand still held in the undone shape must drop before it counts again.
    input.reset({ requireRelease: true });
    return true;
  }, [canUndo, input]);

  // The "sign it again" message lasts until the hand has dropped.
  useEffect(() => {
    if (justUndone && !input.waitingForRelease) setJustUndone(false);
  }, [justUndone, input.waitingForRelease]);

  const undoRef = useRef(undoLetter);
  useEffect(() => {
    undoRef.current = undoLetter;
  }, [undoLetter]);

  // Backspace undoes the last letter, for players without a camera.
  useEffect(() => {
    if (!spellMode || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Backspace' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (undoRef.current()) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spellMode]);

  /** Whether the hint is on offer: after a mistake, or once opened. */
  const hintShown =
    spellMode && spell !== null && !reading && ended === null && storyBreak === null && (input.mistake || hintOpen);
  /** On a phone the open hint covers the camera bar instead of growing it, so no choice moves. */
  const hintOverBar = narrow && hintShown && hintOpen;

  // The hint comes in two steps for letters the player knows from memory
  // (phase 2): first the words, then, if they still have trouble, the
  // picture. Letters still learned with pictures (phase 1) show it at once.
  const hintLetters = spell ? spellExpected(spell) : [];
  const memoryLetters = hintLetters.filter((l) => signPhase(progress.deck[l]) === 2);
  const heldBack: readonly SignLetter[] = pictureShown ? [] : memoryLetters;
  const memoryKey = memoryLetters.join('');

  /** Shows the pictures. Each From Memory letter counts as a peek (back for review tomorrow). No XP. */
  const peekPicture = useCallback(() => {
    if (pictureShown || memoryKey === '') return;
    setPictureShown(true);
    for (const letter of memoryKey) {
      if (isSignLetter(letter)) dispatch({ type: 'spell-peeked', letter });
    }
  }, [memoryKey, pictureShown, dispatch]);

  // Still stuck PICTURE_AFTER_MS after opening the hint: show the pictures.
  // The clock only runs while the player is not mid-sign (no hold filling, no
  // expected letter in view) and the page is visible.
  const signingNow = activeLetterOf(input.current.letter, hintLetters) || input.hold.progress > 0;
  const signingRef = useRef(signingNow);
  signingRef.current = signingNow;
  const waitingForPicture = hintShown && hintOpen && heldBack.length > 0;
  useEffect(() => {
    if (!waitingForPicture) return;
    let elapsed = 0;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (signingRef.current) return;
      elapsed += PICTURE_TICK_MS;
      if (elapsed >= PICTURE_AFTER_MS) peekPicture();
    }, PICTURE_TICK_MS);
    return () => clearInterval(timer);
  }, [waitingForPicture, peekPicture]);

  const undoButton = canUndo && spell ? (
    <Tappable
      accessibilityRole="button"
      accessibilityLabel={copy.story.undoA11y(spell.typed.slice(-1))}
      onPress={undoLetter}
      style={styles.undoButton}
    >
      <Text style={styles.undoButtonText}>
        {narrow ? copy.story.undoNarrow : copy.story.undoWide}
      </Text>
    </Tappable>
  ) : null;

  const backToStart = () => {
    requestRef.current += 1;
    setGenerating(false);
    setError(null);
    setContinuing(null);
    setIsGenerated(false);
    setCelebrate(null);
    setEnded(null);
    setStoryBreak(null);
    setSpelled([]);
    setBurst(null);
    setStep(1);
    setPeeked(new Set());
    setScene(getScene(introSceneId) ?? null);
    setSceneId(introSceneId);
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
   * The next-letter picture hint for one spell-mode card (only for letters
   * still learned with pictures, phase 1).
   */
  const spellNextHint = (word: string, active: boolean): SpellWordProps['nextHint'] => {
    if (!spellMode || !spell || !active) return null;
    const nextLetter = word[spell.typed.length];
    if (nextLetter === undefined || !isSignLetter(nextLetter)) return null;
    if (signPhase(progress.deck[nextLetter]) !== 1) return null;
    return { letter: nextLetter, ...(compact ? fitSign(nextLetter, 34, 34) : fitSign(nextLetter, 40, 40)) };
  };

  const lettersSoFar = copy.story.lettersSoFar(spellingLetters(spellingChapter(sceneId) ?? 1).join(' '));

  /**
   * The one status message, shown beside the camera (narrow) or under it
   * (wide), so the wording never drifts between layouts.
   */
  const renderStatus = () => {
    const textStyle = [styles.barStatusText, !narrow && styles.statusCentered];
    const hintStyle = [styles.barStatusHint, !narrow && styles.statusCentered];
    const trackStyle = styles.barHoldTrack;
    const coachStyle = [styles.coachTextLight, !narrow && styles.statusCentered];
    // What to sign next comes first; finished letters are marked as done, so
    // they never read as an instruction.
    const nextLetters = spell ? spellExpected(spell) : [];
    const spellingLine =
      spellMode && spell && spell.typed.length > 0 && nextLetters.length > 0 ? (
        <>
          {narrow ? (
            // One row on a phone: what to sign and what's done beside Undo, so
            // the 44 px button never adds a line to the bar.
            <View style={styles.nextRow}>
              <View style={styles.nextColumnNarrow}>
                <Text style={[styles.nextSign, styles.nextSignNarrow]}>
                  {copy.story.nowSign(nextLetters.join(' or '))}
                </Text>
                <Text style={styles.doneLetters} numberOfLines={1}>
                  {copy.story.doneLetters(`${[...spell.typed].join(' ')} ✓`)}
                </Text>
              </View>
              {undoButton}
            </View>
          ) : (
            <Text style={[styles.nextSign, styles.statusCentered]}>
              {copy.story.nowSign(nextLetters.join(' or '))}
            </Text>
          )}
          {narrow ? null : (
            <View style={[styles.nextRow, styles.doneRowWide]}>
              <Text style={styles.doneLetters}>
                {copy.story.doneLetters([...spell.typed].map((l) => `${l} ✓`).join('  '))}
              </Text>
              {undoButton}
            </View>
          )}
        </>
      ) : null;
    const coachText = coach ? <Text style={coachStyle}>{coach}</Text> : null;
    const lastTyped = spell ? spell.typed.slice(-1) : '';
    const doubleLine =
      spellMode &&
      spell &&
      spell.typed.length > 0 &&
      spellExpected(spell).some((l) => l === lastTyped) ? (
        <Text style={coachStyle}>{copy.story.doubleLetter(lastTyped)}</Text>
      ) : null;
    // A phone bar has room for one extra line: the double-letter cue wins.
    const coachLine = narrow && doubleLine ? null : coachText;

    if (ended !== null) {
      return <Text style={textStyle}>{copy.story.endedStatus}</Text>;
    }

    if (storyBreak !== null) {
      return <Text style={textStyle}>{copy.story.storyBreakStatus}</Text>;
    }

    if (reading) {
      return <Text style={textStyle}>{copy.story.readFirst(readSecondsLeft)}</Text>;
    }

    if (input.waitingForRelease && justUndone) {
      return (
        <>
          {spellingLine}
          <Text style={textStyle}>{copy.story.afterUndoStatus}</Text>
        </>
      );
    }

    if (input.waitingForRelease) {
      return (
        <>
          {spellingLine}
          <Text style={textStyle}>{copy.story.betweenChoicesStatus}</Text>
          {coachLine}
          {doubleLine}
        </>
      );
    }

    if (input.motion) {
      return (
        <>
          {spellingLine}
          <Text style={textStyle}>{motionCue(input.motion)}</Text>
          {coachLine}
        </>
      );
    }

    if (activeLetter) {
      // In spell mode the active letter can be any SignLetter; accents stay
      // narrowed to choice ids, everything else uses a neutral blue.
      const accent = isChoiceId(activeLetter) ? ACCENTS[activeLetter] : colors.blue;
      return (
        <>
          {spellingLine}
          <Text style={textStyle}>
            {`${activeLetter}: ${
              holdCue(holdProgress, spellMode ? input.currentGrade?.tier : undefined) ??
              copy.story.holdThere
            }`}
          </Text>
          <View
            style={trackStyle}
            role="progressbar"
            aria-label={copy.story.holdingA11y(activeLetter)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(holdProgress * 100)}
          >
            <View
              style={[styles.cameraHoldFill, { width: holdWidth, backgroundColor: accent }]}
            />
          </View>
          {coachLine}
          {doubleLine}
        </>
      );
    }

    if (handSeen) {
      return (
        <>
          {spellingLine}
          {/* While spelling, the specific tip replaces the general line, so the status stays short. */}
          {spellMode && input.current.hints[0] ? null : (
            <Text style={textStyle}>{copy.story.handSpotted}</Text>
          )}
          {input.current.hints[0] ? (
            <Text style={hintStyle}>{input.current.hints[0]}</Text>
          ) : null}
          {coachLine}
          {doubleLine}
        </>
      );
    }

    return (
      <>
        {spellingLine}
        <Text style={textStyle}>{copy.story.raiseHand}</Text>
        {coachLine}
        {doubleLine}
      </>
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
        aria-label={copy.story.cameraRegionA11y}
        style={
          narrow
            ? [styles.cameraBar, hintOverBar && [
                  styles.cameraBarHintOpen,
                  // Never shorter than the closed bar with its full-size camera.
                  // onLayout heights are whole pixels; half a pixel less can only
                  // move the choices up, never down.
                  { minHeight: Math.max(CLOSED_BAR_HEIGHT, barHeight - 0.5) },
                ]]
            : [styles.cameraFloat, { right: boxRight }]
        }
        onLayout={
          narrow && !hintOverBar ? (e) => setBarHeight(e.nativeEvent.layout.height) : undefined
        }
      >
        <HandCamera
          onHand={input.onHand}
          size={cameraSizeFor(hintOverBar)}
          alignTop={hintOverBar}
          highlight={cameraHighlight}
          debug={showDebug}
          idle={reading || continuing !== null || resting}
          trail={motionTrail(input.motion)}
        />
        <View
          style={narrow ? styles.cameraBarBody : styles.cameraFloatBody}
          onLayout={narrow ? undefined : (e) => setBoxBodyHeight(Math.round(e.nativeEvent.layout.height))}
        >
          {/* Under the open hint the status is hidden, so the bar keeps its size. */}
          {hintOverBar ? null : renderStatus()}
          {hintShown && spell && !narrow ? (
            <SpellHint
              letters={spellExpected(spell)}
              open={hintOpen}
              onOpen={() => setHintOpen(true)}
              hidden={heldBack}
              onPeek={peekPicture}
              onClose={() => setHintOpen(false)}
            />
          ) : null}
        </View>
        {hintOverBar && spell ? (
          <View style={styles.barHint}>
            <View style={styles.barHintBody}>
              <SpellHint
                letters={hintLetters}
                open
                variant="bar"
                onOpen={() => setHintOpen(true)}
                // One letter's picture goes in the side column, so the tip keeps its width.
                hidden={hintLetters.length === 1 ? hintLetters : heldBack}
              />
            </View>
            <View style={styles.barHintSide}>
              <Tappable
                accessibilityRole="button"
                accessibilityLabel={copy.story.closeHintA11y}
                onPress={() => setHintOpen(false)}
                style={styles.barHintClose}
              >
                <Text style={styles.barHintCloseText}>✕</Text>
              </Tappable>
              {heldBack.length > 0 ? (
                <Tappable
                  accessibilityRole="button"
                  accessibilityLabel={copy.story.showHintPicturesA11y(
                    heldBack.join(', '),
                    heldBack.length === 1,
                  )}
                  onPress={peekPicture}
                  style={styles.barHintPeek}
                >
                  <Text style={styles.barHintPeekText}>{copy.story.barHintPeek}</Text>
                </Tappable>
              ) : hintLetters.length === 1 && hintLetters[0] ? (
                <SignImage letter={hintLetters[0]} {...fitSign(hintLetters[0], BAR_PICTURE, BAR_PICTURE)} />
              ) : null}
            </View>
          </View>
        ) : null}
        {/* Undo stays under the small camera while the hint covers the bar. */}
        {hintOverBar && undoButton ? <View style={styles.barUndo}>{undoButton}</View> : null}
        {!narrow && showDebug ? (
          <DebugOverlay scores={input.scores} hold={input.hold} waitingForRelease={input.waitingForRelease} />
        ) : null}
        {narrow ? null : (
          <>
            {/* The open hint needs the room on short laptop screens. */}
            {hintShown && hintOpen ? null : (
              <Text style={[styles.placementTip, resting && styles.signHidden]}>
                {PLACEMENT_TIP}
              </Text>
            )}
            <Text style={[styles.noCameraHint, resting && styles.signHidden]}>
              {copy.story.noCameraHint}
            </Text>
          </>
        )}
      </View>

      <PageScroll
        ref={storyScrollRef}
        contentContainerStyle={[styles.scroll, compact && styles.scrollCompact]}
        moreLabel={copy.story.moreChoices}
        extraBelow={extrasHeight + SCROLL_END}
      >
        <View style={[styles.column, !narrow && styles.columnWide]}>
          <View style={styles.genreBar}>
            <Text style={styles.genreName}>
              {`${story.emoji} ${story.title} · ${copy.story.endingsCount(
                endingIds.filter((id) => progress.endings.includes(id)).length,
                endingIds.length,
                narrow,
              )}`}
            </Text>
            <Tappable accessibilityRole="button" onPress={onChangeStory} style={styles.changeStory}>
              <Text style={styles.changeStoryText}>{copy.story.changeStory}</Text>
            </Tappable>
            {step > 1 || isGenerated ? (
              <Tappable accessibilityRole="button" onPress={backToStart} style={styles.changeStory}>
                <Text style={styles.changeStoryText}>{copy.story.startOver}</Text>
              </Tappable>
            ) : null}
          </View>
          <View style={[styles.main, compact && styles.mainCompact]}>
            {/* By the button that failed, not below the choices. */}
            {error && !continuing ? (
              <Text style={styles.error} accessibilityRole="alert">
                {error}
              </Text>
            ) : null}
            {loading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color={colors.coralBold} />
              </View>
            ) : !scene ? (
              <View style={styles.promptCard}>
                <Text style={styles.promptText}>{copy.story.needsFreshStart}</Text>
                {spellMode ? null : (
                  <Button
                    label={generating ? copy.story.generating : copy.story.generateNewScene}
                    onPress={() => void generateScene(null)}
                    disabled={generating}
                    style={styles.backButton}
                  />
                )}
              </View>
            ) : ended !== null ? (
              <View style={styles.outcomeCard}>
                <Text style={styles.outcomeKicker}>{copy.story.theEnd}</Text>
                <Text style={styles.outcomeTitle} role="heading" aria-level={2}>
                  {ended}
                </Text>
                <Text style={styles.outcomeText}>
                  {copy.story.wordsSpelled(spelled.length, spelled.join(', '))}
                </Text>
                <View style={styles.outcomeActions}>
                  <Button label={copy.story.playAgain} onPress={backToStart} />
                  <Button
                    variant="secondary"
                    label={copy.story.chooseAnotherStory}
                    onPress={onChangeStory}
                  />
                </View>
              </View>
            ) : storyBreak !== null ? (
              (() => {
                const chapter = spellingChapter(storyBreak.nextSceneId) ?? 1;
                return (
                  <StoryBreak
                    word={storyBreak.word}
                    text={storyBreak.text}
                    chapter={chapter}
                    newLetters={newSpellingLetters(chapter)}
                  />
                );
              })()
            ) : (
              <>
                {spellMode && reading && !compact ? (
                  <View style={styles.readBanner}>
                    <Text style={styles.readBannerTitle}>{copy.story.timeToRead}</Text>
                    <Text style={styles.readBannerCount}>{copy.story.spellIn(readSecondsLeft)}</Text>
                    <Tappable
                      accessibilityRole="button"
                      onPress={() => setReadSecondsLeft(0)}
                      style={styles.readBannerButton}
                    >
                      <Text style={styles.readBannerButtonText}>{copy.story.imReady}</Text>
                    </Tappable>
                  </View>
                ) : null}

                <View style={[styles.promptCard, compact && styles.promptCardCompact]}>
                  <View style={[styles.promptTop, compact && styles.promptTopCompact]}>
                    <Text style={styles.counter}>
                      {spellMode
                        ? copy.story.chapterOf(spellingChapter(scene.id), LETTER_PACKS.length)
                        : copy.story.sceneNumber(step, isGenerated)}
                    </Text>
                    {reading && spellMode && compact ? (
                      <Tappable
                        accessibilityRole="button"
                        onPress={() => setReadSecondsLeft(0)}
                        style={styles.readyButton}
                      >
                        <View style={styles.readyPill}>
                          <Text style={styles.readyButtonText}>
                            {copy.story.imReadyCount(readSecondsLeft)}
                          </Text>
                        </View>
                      </Tappable>
                    ) : spellMode && narrow && hintShown && !hintOpen ? (
                      <Tappable
                        accessibilityRole="button"
                        accessibilityLabel={copy.story.showHintA11y}
                        onPress={() => setHintOpen(true)}
                        style={styles.readyButton}
                      >
                        <View style={[styles.readyPill, styles.generatePill]}>
                          <Text style={styles.readyButtonText}>{copy.story.hintPill}</Text>
                        </View>
                      </Tappable>
                    ) : spellMode ? (
                      <Text style={styles.counterHint}>
                        {reading ? copy.story.readTheStory : copy.story.spellYourAnswer}
                      </Text>
                    ) : continuing ? null : (
                      <Tappable
                        accessibilityRole="button"
                        onPress={() => void generateScene(null)}
                        disabled={generating}
                        style={[styles.readyButton, generating && styles.generateButtonDisabled]}
                      >
                        <View style={[styles.readyPill, styles.generatePill]}>
                          <Text style={styles.readyButtonText}>
                            {generating ? copy.story.generating : copy.story.generateNewScene}
                          </Text>
                        </View>
                      </Tappable>
                    )}
                  </View>
                  <Text
                    style={[styles.promptText, compact && styles.promptTextCompact]}
                    accessibilityLiveRegion="polite"
                  >
                    {scene.prompt}
                  </Text>
                  {spellMode && !compact ? (
                    <Text style={styles.hint}>{lettersSoFar}</Text>
                  ) : null}
                </View>

                {celebrate ? (
                  <View style={styles.celebrate}>
                    <Text style={styles.celebrateText}>{celebrate}</Text>
                  </View>
                ) : null}

                {continuing ? (
                  <View style={styles.outcomeCard}>
                    <Text style={styles.outcomeKicker}>{copy.story.youChose}</Text>
                    <Text style={styles.outcomeTitle}>{continuing.choice}</Text>
                    {generating ? (
                      <>
                        <Text style={styles.outcomeText}>{copy.story.whatHappensNext}</Text>
                        <ActivityIndicator color={colors.coralBold} />
                      </>
                    ) : (
                      <>
                        <Text style={styles.outcomeText}>{copy.story.sceneDidNotLoad}</Text>
                        <Button
                          label={copy.story.tryAgain}
                          onPress={() => void generateScene(continuing)}
                          style={styles.backButton}
                        />
                      </>
                    )}
                  </View>
                ) : (
                  <View style={[styles.choiceList, compact && styles.choiceListCompact]}>
                    {CHOICE_IDS.map((id) => {
                      const choice = scene.choices.find((c) => c.id === id);
                      if (!choice) return null;
                      const accent = ACCENTS[id];
                      const isActive = activeChoice === id;
                      const tagColor = ACCENT_TEXT[id];
                      const tagBg = ACCENT_TINT[id];
                      const phase = signPhase(progress.deck[id]);
                      const showPicture = phase === 1 || peeked.has(id);
                      const pictureSize = compact
                        ? fitSign(id, 52, 48)
                        : { height: 64, width: 64 * SIGN_ASPECT[id] };
                      const word = choice.word ?? '';
                      // "B for Boo": only while the choice is signed with one letter.
                      const cue =
                        !spellMode && choice.cue ? splitCue(choice.text, choice.cue) : null;
                      const spellActive =
                        !spellMode || !spell || spell.candidates.includes(word);
                      const nextHint = spellNextHint(word, spellActive);

                      return (
                        <View
                          key={id}
                          style={[
                            styles.choiceCard,
                            compact && styles.choiceCardCompact,
                            { borderColor: isActive ? accent : colors.line },
                            isActive && styles.choiceCardActive,
                            spellMode && !spellActive && styles.choiceCardDim,
                          ]}
                        >
                          {spellMode ? null : (
                            <View
                              pointerEvents={reading ? 'none' : 'auto'}
                              style={[
                                styles.signKey,
                                compact && styles.signKeyCompact,
                                reading && styles.signHidden,
                              ]}
                            >
                              {showPicture ? (
                                <SignImage
                                  letter={id}
                                  width={pictureSize.width}
                                  height={pictureSize.height}
                                />
                              ) : (
                                <View
                                  style={[
                                    styles.memoryBox,
                                    compact && styles.memoryBoxCompact,
                                    { backgroundColor: tagBg },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.memoryLetter,
                                      { color: tagColor },
                                    ]}
                                  >
                                    {id}
                                  </Text>
                                </View>
                              )}
                              {compact ? null : (
                                <View style={[styles.signPill, { backgroundColor: tagBg }]}>
                                  <Text style={[styles.signPillText, { color: tagColor }]}>
                                    {copy.story.signPill(id)}
                                  </Text>
                                </View>
                              )}
                              {phase === 2 && !peeked.has(id) ? (
                                <Tappable
                                  accessibilityRole="button"
                                  accessibilityLabel={copy.story.showPictureA11y(id)}
                                  onPress={() => setPeeked((prev) => new Set(prev).add(id))}
                                  style={styles.peekButton}
                                >
                                  <Text style={styles.peekLink}>{copy.story.peekLink}</Text>
                                </Tappable>
                              ) : null}
                            </View>
                          )}

                          <View style={[styles.choiceBody, compact && styles.choiceBodyCompact]}>
                            <View style={spellMode && compact && styles.spellRow}>
                              {spellMode ? (
                                <View style={reading && styles.wordWaiting}>
                                  <SpellWord
                                    word={word}
                                    typed={spell ? spell.typed : ''}
                                    tiers={spell ? spell.tiers : []}
                                    active={spellActive}
                                    accent={accent}
                                    compact={compact}
                                    nextHint={nextHint}
                                  />
                                </View>
                              ) : null}

                              <View style={styles.kickerRow}>
                                <Text
                                  style={[
                                    styles.kicker,
                                    narrow && styles.kickerNarrow,
                                    { color: tagColor },
                                    reading && (spellMode ? styles.wordWaiting : styles.signHidden),
                                  ]}
                                >
                                  {spellMode
                                    ? copy.story.kickerSpell(word)
                                    : phase === 1
                                      ? copy.story.kickerSign(id)
                                      : copy.story.kickerMemory(id)}
                                </Text>
                                {spellMode ? null : (
                                  <Tappable
                                    accessibilityRole="button"
                                    accessibilityLabel={copy.story.tapWithoutSigningA11y(id, choice.text)}
                                    onPress={() => choose(id)}
                                    style={styles.tapButton}
                                  >
                                    <Text style={styles.tapLink}>
                                      {narrow ? copy.story.orTap : copy.story.orTapToChoose}
                                    </Text>
                                  </Tappable>
                                )}
                              </View>
                            </View>

                            <Text style={[styles.choiceText, compact && styles.choiceTextCompact]}>
                              {cue ? (
                                <>
                                  {cue.before}
                                  <Text
                                    style={[
                                      styles.cueWord,
                                      { color: tagColor, backgroundColor: tagBg },
                                    ]}
                                  >
                                    <Text style={styles.cueLetter}>{cue.match.charAt(0)}</Text>
                                    {cue.match.slice(1)}
                                  </Text>
                                  {cue.after}
                                </>
                              ) : (
                                choice.text
                              )}
                            </Text>

                            {compact ? null : (
                              <View style={styles.tagRow}>
                                <View style={[styles.tag, { backgroundColor: tagBg }]}>
                                  <Text style={[styles.tagText, { color: tagColor }]}>
                                    {cue ? copy.story.letterForCue(id, cue.match) : choice.intent}
                                  </Text>
                                </View>
                              </View>
                            )}

                            {/* The small cards leave this to the bar beside the camera, so they do not grow mid-sign. */}
                            {isActive && !compact ? (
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
                                    { color: tagColor },
                                  ]}
                                >
                                  {copy.story.holdIt}
                                </Text>
                              </>
                            ) : null}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </>
            )}

            {error && continuing ? (
              <Text style={styles.error} accessibilityRole="alert">
                {error}
              </Text>
            ) : null}

            <View
              style={[styles.main, compact && styles.mainCompact]}
              onLayout={(e) => setExtrasHeight(e.nativeEvent.layout.height)}
            >
              {spellMode && compact && !resting ? (
                <Text style={styles.phaseLegend}>{lettersSoFar}</Text>
              ) : null}
              <Text style={styles.phaseLegend}>
                {spellMode ? copy.story.legendSpelling : copy.story.legendLetters}
              </Text>
              {narrow ? (
                <Text style={[styles.placementTip, resting && styles.signHidden]}>
                  {PLACEMENT_TIP}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
      </PageScroll>

      {narrow && showDebug ? (
        <DebugOverlay
          scores={input.scores}
          hold={input.hold}
          waitingForRelease={input.waitingForRelease}
        />
      ) : null}

      <XpToast amount={xpToast ? xpToast.xp : 0} visible={xpToast !== null} />
      {spellMode ? <LetterBurst burst={burst} /> : null}
    </View>
  );
}

/*
 * Sizes written as plain numbers below are tuned so the phone camera bar keeps
 * its height and four choices fit on one screen; they are tied to the layout
 * constants at the top of this file. Everything else comes from the theme.
 */
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: layout.pagePad, paddingBottom: 48, alignItems: 'center' },
  scrollCompact: { paddingTop: 10 },
  column: { width: '100%', maxWidth: 1040, alignItems: 'center' },
  // Leaves the right-hand side free for the floating gesture box.
  columnWide: { paddingRight: BOX_WIDTH + BOX_GAP },
  genreBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: space.sm,
  },
  genreName: { fontSize: fontSize.sm, fontWeight: fontWeight.black, color: colors.ink },
  // 44px to hit, without making the line taller.
  changeStory: { paddingVertical: 14, marginVertical: -8, paddingHorizontal: space.xs },
  changeStoryText: { ...linkStyle },
  phaseLegend: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    textAlign: 'center',
  },
  cameraBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: 10,
    backgroundColor: colors.card,
    borderBottomWidth: 2,
    borderColor: colors.line,
  },
  cameraBarBody: { flex: 1, gap: 6 },
  barHint: {
    position: 'absolute',
    top: 0,
    left: 10 + CAMERA_MINI + 6,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingLeft: 10,
    backgroundColor: colors.yellowTint,
  },
  barHintBody: { flex: 1 },
  barHintSide: {
    alignSelf: 'stretch',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: space.xs,
    paddingRight: 6,
    minWidth: 50,
  },
  barUndo: { position: 'absolute', left: 10, bottom: 10, width: CAMERA_MINI },
  cameraBarHintOpen: { alignItems: 'flex-start' },
  barHintClose: {
    width: layout.hit,
    height: layout.hit,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  barHintPeek: {
    width: layout.hit,
    height: layout.hit,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.yellow,
    backgroundColor: colors.card,
  },
  barHintPeekText: {
    fontSize: fontSize.micro,
    lineHeight: 13,
    fontWeight: fontWeight.bold,
    color: colors.ink,
    textAlign: 'center',
  },
  barHintCloseText: { fontSize: fontSize.xl, fontWeight: fontWeight.black, color: colors.ink },
  cameraFloat: {
    position: 'absolute',
    top: BOX_GAP,
    zIndex: 5,
    width: BOX_WIDTH,
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 3,
    borderColor: colors.line,
    padding: 14,
    ...shadow.raised,
  },
  // A fixed minimum height, so the box does not jump as the message changes.
  cameraFloatBody: { alignSelf: 'stretch', minHeight: 48, justifyContent: 'center', gap: 6 },
  statusCentered: { textAlign: 'center' },
  barStatusText: { color: colors.ink, fontSize: fontSize.sm, fontWeight: fontWeight.black },
  barStatusHint: { color: colors.inkSoft, fontSize: fontSize.xs, fontWeight: fontWeight.medium },
  barHoldTrack: {
    height: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.line,
    overflow: 'hidden',
  },
  nextSign: { fontSize: fontSize.h2, fontWeight: fontWeight.black, color: colors.ink },
  nextSignNarrow: { fontSize: fontSize.xl, lineHeight: 24 },
  nextColumnNarrow: { flex: 1 },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  doneRowWide: { justifyContent: 'center', flexWrap: 'wrap', gap: 10 },
  undoButton: {
    minHeight: layout.hit,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.yellow,
    backgroundColor: colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
  undoButtonText: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.ink },
  doneLetters: { fontSize: fontSize.tight, fontWeight: fontWeight.bold, color: colors.tealDeep },
  main: { alignSelf: 'stretch', gap: 14 },
  mainCompact: { gap: space.sm },
  loadingBox: { paddingVertical: 48, alignItems: 'center' },
  readBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.yellow,
    borderRadius: radius.lg,
    padding: space.md,
  },
  readBannerTitle: { flex: 1, fontSize: fontSize.md, fontWeight: fontWeight.black, color: colors.ink },
  readBannerCount: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.ink },
  readBannerButton: {
    backgroundColor: colors.ink,
    borderRadius: radius.pill,
    justifyContent: 'center',
    minHeight: layout.hit,
    marginVertical: -6,
    paddingHorizontal: space.lg,
  },
  readBannerButtonText: { color: colors.onDark, fontSize: fontSize.sm, fontWeight: fontWeight.black },
  promptCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: space.xl,
    borderWidth: 3,
    borderColor: colors.line,
    ...shadow.card,
  },
  promptTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  counter: {
    backgroundColor: colors.yellow,
    color: colors.ink,
    fontSize: fontSize.tight,
    fontWeight: fontWeight.black,
    paddingHorizontal: space.md,
    paddingVertical: 5,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  counterHint: { ...eyebrowStyle, fontWeight: fontWeight.black },
  // 44px to hit, without making the card taller.
  readyButton: { minHeight: layout.hit, marginVertical: -10, justifyContent: 'center' },
  readyPill: {
    backgroundColor: colors.ink,
    borderRadius: radius.pill,
    paddingVertical: space.xs,
    paddingHorizontal: space.md,
  },
  readyButtonText: { color: colors.onDark, fontSize: fontSize.tight, fontWeight: fontWeight.black },
  promptCardCompact: { paddingVertical: 10, paddingHorizontal: 14 },
  promptTopCompact: { marginBottom: 6 },
  promptTextCompact: { fontSize: fontSize.md, lineHeight: 21 },
  promptText: {
    fontSize: fontSize.lg,
    lineHeight: lineHeight.lg,
    fontWeight: fontWeight.medium,
    color: colors.ink,
  },
  hint: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.inkSoft, marginTop: 10 },
  celebrate: {
    backgroundColor: colors.tealTint,
    borderWidth: 3,
    borderColor: colors.teal,
    borderRadius: radius.xl,
    paddingVertical: 14,
    paddingHorizontal: space.xl,
    alignItems: 'center',
  },
  celebrateText: { fontSize: fontSize.md, fontWeight: fontWeight.black, color: colors.ink },
  choiceList: { gap: space.md },
  choiceListCompact: { gap: space.sm },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 3,
    padding: space.lg,
    ...shadow.card,
  },
  choiceCardCompact: { paddingVertical: 8, paddingHorizontal: 10, gap: 10, alignItems: 'center' },
  choiceCardActive: { backgroundColor: colors.bg, ...shadow.raised },
  choiceCardDim: { opacity: 0.55 },
  signKey: { alignItems: 'center', gap: space.sm, width: 88 },
  signKeyCompact: { width: 56, gap: 2 },
  // Keeps its space, so the cards do not jump when the signs appear.
  signHidden: { opacity: 0 },
  // Spelling: the word stays faintly visible while reading, so the space never looks unloaded.
  wordWaiting: { opacity: 0.35 },
  memoryBox: {
    height: 64,
    width: 64,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memoryBoxCompact: { height: 44, width: 44, borderRadius: radius.md },
  memoryLetter: { fontSize: fontSize.display, fontWeight: fontWeight.black },
  peekButton: { alignItems: 'center', paddingVertical: 15, marginVertical: -13, paddingHorizontal: space.xs },
  peekLink: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    textDecorationLine: 'underline',
  },
  signPill: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: space.xs },
  signPillText: { fontSize: fontSize.xs, fontWeight: fontWeight.black, letterSpacing: 0.4 },
  choiceBody: { flex: 1, gap: space.sm },
  choiceBodyCompact: { gap: 3 },
  // The word and "Spell ... to" share a line, so four choices fit on a phone.
  spellRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 2 },
  kickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  kicker: {
    fontSize: fontSize.micro,
    fontWeight: fontWeight.black,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  kickerNarrow: { letterSpacing: 0.1, flexShrink: 1 },
  choiceTextCompact: { fontSize: 15, lineHeight: lineHeight.sm },
  choiceText: {
    fontSize: fontSize.md,
    lineHeight: lineHeight.md,
    fontWeight: fontWeight.medium,
    color: colors.ink,
  },
  cueWord: { fontWeight: fontWeight.black, borderRadius: radius.sm },
  cueLetter: { fontSize: fontSize.xl, textDecorationLine: 'underline' },
  tagRow: { flexDirection: 'row' },
  tag: { borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: space.xs },
  tagText: {
    fontSize: fontSize.micro,
    fontWeight: fontWeight.black,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  holdTrack: {
    height: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.line,
    overflow: 'hidden',
  },
  holdFill: { height: 12, borderRadius: radius.pill },
  holdLabel: { fontSize: fontSize.xs, fontWeight: fontWeight.black },
  // 44px to hit, without making the line taller.
  tapButton: {
    paddingVertical: 15,
    marginVertical: -15,
    paddingHorizontal: space.sm,
    marginRight: -space.sm,
  },
  tapLink: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    textDecorationLine: 'underline',
  },
  outcomeCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 3,
    borderColor: colors.teal,
    padding: space.xl,
    gap: 10,
    ...shadow.card,
  },
  outcomeKicker: { ...eyebrowStyle, fontWeight: fontWeight.black, color: colors.tealDeep },
  outcomeTitle: { fontSize: fontSize.xl, fontWeight: fontWeight.black, color: colors.ink },
  outcomeText: {
    fontSize: fontSize.md,
    lineHeight: lineHeight.md,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
  },
  outcomeActions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs },
  backButton: { alignSelf: 'flex-start', marginTop: space.xs },
  generatePill: { backgroundColor: colors.blueDeep },
  generateButtonDisabled: { opacity: 0.6 },
  error: { color: colors.coralDeep, fontWeight: fontWeight.bold, textAlign: 'center' },
  cameraHoldFill: { height: 12, borderRadius: radius.pill },
  coachTextLight: { fontSize: fontSize.xs, fontWeight: fontWeight.bold, color: colors.coralDeep },
  placementTip: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: colors.ink,
    textAlign: 'center',
  },
  noCameraHint: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.medium,
    color: colors.inkSoft,
    textAlign: 'center',
  },
});
