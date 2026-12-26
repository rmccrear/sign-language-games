import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  ALL_LETTERS,
  SAMPLE_LIMITS,
  SIGN_LETTERS,
  isMotionLetter,
  type AnyLetter,
  type DominantHand,
  type SampleLabel,
  type SampleTake,
  type SignLetter,
  type SignerFluency,
} from '@sign-language-games/shared';
import HandCamera from '../src/hand/HandCamera';
import { copy } from '../src/copy/en';
import { PageScroll } from '../src/nav/PageScroll';
import useTakeRecorder from '../src/contribute/useTakeRecorder';
import {
  addLocalTake,
  clearLocalTakes,
  downloadTakesJson,
  loadLocalTakes,
  loadProfile,
  saveProfile,
  submitTake,
  type SignerProfile,
} from '../src/contribute/contributeStore';
import { Tappable } from '../src/ui/Tappable';
import {
  cardStyle,
  colors,
  fontSize,
  fontWeight,
  layout,
  lineHeight,
  linkStyle,
  radius,
  space,
} from '../src/ui/theme';

type Step = 'intro' | 'capture';

type Status = { kind: 'success' | 'info' | 'error'; text: string };

const FLUENCY_LABELS: Record<SignerFluency, string> = copy.contribute.fluency;

const FLUENCY_ORDER: readonly SignerFluency[] = ['fluent', 'teacher', 'learning'];

const HAND_LABELS: Record<DominantHand, string> = copy.contribute.hand;

const HAND_ORDER: readonly DominantHand[] = ['right', 'left'];

/** Letters the app already recognizes (built without casts from the shared tuple). */
const RECOGNIZED: ReadonlySet<string> = (() => {
  const set = new Set<string>();
  for (const letter of SIGN_LETTERS) set.add(letter);
  return set;
})();

// What PageScroll and the page header take from the window.
const HEADER_HEIGHT = 64;
const SCROLL_STRIP_HEIGHT = 60;

function Pill({
  label,
  selected,
  onPress,
  small,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  small?: boolean;
}) {
  return (
    <Tappable
      onPress={onPress}
      accessibilityRole="button"
      aria-pressed={selected}
      style={[
        styles.pill,
        small ? styles.pillSmall : null,
        selected ? styles.pillSelected : null,
      ]}
    >
      <Text
        style={[
          styles.pillText,
          small ? styles.pillTextSmall : null,
          selected ? styles.pillTextSelected : null,
        ]}
      >
        {label}
      </Text>
    </Tappable>
  );
}

export default function ContributeScreen() {
  const { width, height } = useWindowDimensions();
  const small = width < 600;
  const wide = width >= 900;

  const recordBlockWidth = Math.round(
    Math.min(520, Math.max(320, ((height - 64 - 250) * 4) / 3)),
  );
  // Heights of everything around the camera, measured, so it can take what is left.
  const [topHeight, setTopHeight] = useState(0);
  const [pickHeight, setPickHeight] = useState(0);
  const [actionsHeight, setActionsHeight] = useState(0);

  const [profile, setProfile] = useState<SignerProfile | null>(null);
  const [step, setStep] = useState<Step>('intro');

  const [fluency, setFluency] = useState<SignerFluency | undefined>(undefined);
  const [dominantHand, setDominantHand] = useState<DominantHand | undefined>(undefined);
  const [consent, setConsent] = useState(false);

  const [letter, setLetter] = useState<AnyLetter>('A');
  const [label, setLabel] = useState<SampleLabel>('good');
  const [note, setNote] = useState('');
  const [localTakes, setLocalTakes] = useState<SampleTake[]>([]);
  const [sessionCounts, setSessionCounts] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<Status | null>(null);
  const [saving, setSaving] = useState(false);

  const recorder = useTakeRecorder();

  useEffect(() => {
    const loaded = loadProfile();
    setProfile(loaded);
    setFluency(loaded.fluency);
    setDominantHand(loaded.dominantHand);
    setConsent(loaded.consented);
    setLocalTakes(loadLocalTakes());
    if (loaded.consented) setStep('capture');
  }, []);

  const handleStartContributing = useCallback(() => {
    if (profile === null) return;
    const next: SignerProfile = { signerId: profile.signerId, consented: true };
    if (fluency !== undefined) next.fluency = fluency;
    if (dominantHand !== undefined) next.dominantHand = dominantHand;
    saveProfile(next);
    setProfile(next);
    setStatus(null);
    setStep('capture');
  }, [profile, fluency, dominantHand]);

  const handleClearLocal = useCallback(() => {
    clearLocalTakes();
    setLocalTakes([]);
  }, []);

  const handleSaveTake = useCallback(async () => {
    if (profile === null || saving) return;

    const take = recorder.buildTake({ letter, label, profile, note });
    if (take === null) {
      setStatus({
        kind: 'error',
        text: copy.contribute.tooFewFrames,
      });
      return;
    }

    setSaving(true);
    setLocalTakes(addLocalTake(take));

    const result = await submitTake(take);
    if (result.ok) {
      setStatus({ kind: 'success', text: copy.contribute.sent });
    } else {
      setStatus({
        kind: 'info',
        text: copy.contribute.savedLocalOnly(result.error),
      });
    }

    recorder.discard();
    setNote('');
    setSessionCounts((prev) => ({ ...prev, [letter]: (prev[letter] ?? 0) + 1 }));
    setSaving(false);
  }, [profile, saving, recorder, letter, label, note]);

  // Most common top letter across the recorded frames (frame.scores[0]).
  const thoughtSummary = useMemo(() => {
    const counts = new Map<SignLetter, number>();
    let withScores = 0;
    for (const frame of recorder.frames) {
      const top = frame.scores[0];
      if (top === undefined) continue;
      withScores += 1;
      counts.set(top.letter, (counts.get(top.letter) ?? 0) + 1);
    }
    if (withScores === 0) return null;
    let bestLetter: SignLetter | null = null;
    let bestCount = 0;
    for (const [candidate, count] of counts) {
      if (count > bestCount) {
        bestLetter = candidate;
        bestCount = count;
      }
    }
    if (bestLetter === null) return null;
    return { letter: bestLetter, count: bestCount };
  }, [recorder.frames]);

  if (profile === null) {
    return (
      <PageScroll
        contentContainerStyle={[
          styles.scrollContent,
          small ? styles.scrollContentSmall : null,
        ]}
      >
        <View style={styles.page}>
          <View style={[styles.card, small ? styles.cardSmall : null]}>
            <Text style={styles.title}>{copy.contribute.loading}</Text>
          </View>
        </View>
      </PageScroll>
    );
  }

  const contributingAs =
    profile.fluency !== undefined ? FLUENCY_LABELS[profile.fluency] : copy.contribute.defaultRole;

  const reviewing = recorder.phase === 'review';
  // The camera shrinks so that Record, or Save after a take, always stays on screen.
  const cameraHeight =
    height -
    HEADER_HEIGHT -
    SCROLL_STRIP_HEIGHT -
    (small ? 24 + 10 : 40 + 16) -
    topHeight -
    (wide ? 0 : pickHeight) -
    actionsHeight;
  const cameraWidth = Math.round(Math.max(160, Math.min(640, (cameraHeight * 4) / 3)));

  const busy = recorder.phase === 'countdown' || recorder.phase === 'recording';

  const topLive = recorder.liveScores[0];
  const liveText =
    recorder.handVisible && topLive !== undefined
      ? copy.contribute.liveDetected(topLive.letter, Math.round(topLive.score * 100))
      : copy.contribute.liveNone;

  const thoughtText =
    thoughtSummary === null
      ? copy.contribute.thoughtNone
      : copy.contribute.thoughtSummary(
          thoughtSummary.letter,
          thoughtSummary.count,
          recorder.frames.length,
        );

  const sessionEntries = ALL_LETTERS.map(
    (l) => [l, sessionCounts[l] ?? 0] as const,
  ).filter(([, count]) => count > 0);
  const sessionTotal = sessionEntries.reduce((sum, [, count]) => sum + count, 0);

  return (
    <PageScroll
      contentContainerStyle={[
        styles.scrollContent,
        small ? styles.scrollContentSmall : null,
      ]}
    >
      <View
        style={[
          styles.page,
          wide && step === 'capture' ? styles.pageWide : null,
        ]}
      >
        {step === 'intro' ? (
          <View style={[styles.card, small ? styles.cardSmall : null]}>
            <Text style={[styles.title, small ? styles.titleSmall : null]} role="heading" aria-level={1}>
              {copy.contribute.introTitle}
            </Text>
            <Text
              style={[styles.paragraph, small ? styles.paragraphSmall : null]}
            >
              {copy.contribute.introParagraph}
            </Text>

            <Text
              style={[styles.subheading, small ? styles.subheadingSmall : null]}
              role="heading"
              aria-level={2}
            >
              {copy.contribute.whatWeSaveHeading}
            </Text>
            <View style={styles.bulletList}>
              <Text style={styles.bullet}>{copy.contribute.whatWeSavePoints}</Text>
              <Text style={styles.bullet}>{copy.contribute.whatWeSaveMeta}</Text>
            </View>
            <Text style={styles.privacyLine}>{copy.contribute.privacyLine}</Text>

            <Text
              style={[styles.question, small ? styles.questionIntroSmall : null]}
            >
              {copy.contribute.howDoYouSign}
            </Text>
            <View style={styles.pillRow}>
              {FLUENCY_ORDER.map((value) => (
                <Pill
                  key={value}
                  label={FLUENCY_LABELS[value]}
                  selected={fluency === value}
                  onPress={() => setFluency(value)}
                />
              ))}
            </View>

            <Text
              style={[styles.question, small ? styles.questionIntroSmall : null]}
            >
              {copy.contribute.whichHand}
            </Text>
            <View style={styles.pillRow}>
              {HAND_ORDER.map((value) => (
                <Pill
                  key={value}
                  label={HAND_LABELS[value]}
                  selected={dominantHand === value}
                  onPress={() => setDominantHand(value)}
                />
              ))}
            </View>

            <Tappable
              onPress={() => setConsent((c) => !c)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consent }}
              style={[
                styles.consentRow,
                small ? styles.consentRowSmall : null,
              ]}
            >
              <View style={[styles.checkbox, consent ? styles.checkboxChecked : null]}>
                {consent ? <Text style={styles.checkboxMark}>✓</Text> : null}
              </View>
              <Text style={styles.consentText}>{copy.contribute.consentText}</Text>
            </Tappable>

            <Tappable
              onPress={handleStartContributing}
              disabled={!consent}
              accessibilityRole="button"
              accessibilityState={{ disabled: !consent }}
              style={[
                styles.primaryButton,
                small ? styles.primaryButtonSmall : null,
                !consent ? styles.primaryButtonDisabled : null,
              ]}
            >
              <Text style={styles.primaryButtonText}>{copy.contribute.startContributing}</Text>
            </Tappable>
          </View>
        ) : (
          <View style={[styles.card, small ? styles.cardSmall : null]}>
            <View onLayout={(e) => setTopHeight(e.nativeEvent.layout.height)}>
              <View style={styles.headerRow}>
                <Text
                  style={[
                    styles.headerTitle,
                    small ? styles.headerTitleSmall : null,
                  ]}
                  numberOfLines={small ? 2 : undefined}
                >
                  {/* A phone has no room for the banner, so the result goes here. */}
                  {small && status !== null
                    ? status.text
                    : copy.contribute.contributingAs(contributingAs)}
                </Text>
                <Tappable
                  onPress={() => setStep('intro')}
                  accessibilityRole="button"
                  style={styles.linkButtonWrap}
                >
                  <Text style={styles.linkButton}>{copy.contribute.editMyInfo}</Text>
                </Tappable>
              </View>

              {status !== null && !small ? (
                <View
                  style={[
                    styles.banner,
                    status.kind === 'error'
                      ? styles.bannerError
                      : status.kind === 'success'
                        ? styles.bannerSuccess
                        : styles.bannerInfo,
                  ]}
                >
                  <Text
                    style={styles.bannerText}
                    accessibilityRole={status.kind === 'error' ? 'alert' : undefined}
                    accessibilityLiveRegion="polite"
                  >
                    {status.text}
                  </Text>
                </View>
              ) : null}

            </View>

            <View style={wide ? styles.blocksRow : null}>
              {/* Pick block */}
              <View
                style={wide ? styles.pickBlockWide : null}
                onLayout={(e) => setPickHeight(e.nativeEvent.layout.height)}
              >
                <View
                  style={[
                    styles.letterGrid,
                    small ? styles.letterGridSmall : null,
                  ]}
                >
                  {ALL_LETTERS.map((l) => {
                    const selected = l === letter;
                    const recognized = RECOGNIZED.has(l);
                    return (
                      <Tappable
                        key={l}
                        onPress={() => setLetter(l)}
                        accessibilityRole="button"
                        accessibilityLabel={copy.contribute.letterA11y(l, recognized)}
                        aria-pressed={selected}
                        style={[
                          styles.letterButton,
                          selected ? styles.letterButtonSelected : null,
                        ]}
                      >
                        <Text
                          style={[
                            styles.letterButtonText,
                            selected ? styles.letterButtonTextSelected : null,
                          ]}
                        >
                          {l}
                        </Text>
                        {recognized ? (
                          <Text
                            style={[
                              styles.letterBadge,
                              selected ? styles.letterBadgeSelected : null,
                            ]}
                          >
                            ✓
                          </Text>
                        ) : null}
                      </Tappable>
                    );
                  })}
                </View>

                <Text
                  style={[
                    styles.question,
                    small ? styles.questionCaptureSmall : null,
                  ]}
                >
                  {copy.contribute.whatKindOfExample}
                </Text>
                <View
                  style={[styles.pillRow, small ? styles.pillRowTight : null]}
                >
                  <Pill
                    small={small}
                    label={copy.contribute.labelGood}
                    selected={label === 'good'}
                    onPress={() => setLabel('good')}
                  />
                  <Pill
                    small={small}
                    label={copy.contribute.labelMistake}
                    selected={label === 'mistake'}
                    onPress={() => setLabel('mistake')}
                  />
                  <Pill
                    small={small}
                    label={copy.contribute.labelNotSign}
                    selected={label === 'not-sign'}
                    onPress={() => setLabel('not-sign')}
                  />
                </View>
                {label === 'mistake' && !reviewing ? (
                  <Text style={styles.caption}>{copy.contribute.mistakeCaption}</Text>
                ) : null}
                {label === 'not-sign' && !reviewing ? (
                  <Text style={styles.caption}>{copy.contribute.notSignCaption}</Text>
                ) : null}
              </View>

              {/* Record block */}
              <View style={wide ? { width: recordBlockWidth } : null}>
                <View
                  style={[
                    styles.cameraWrap,
                    small ? styles.cameraWrapSmall : null,
                    { width: '100%', maxWidth: cameraWidth, alignSelf: 'center' },
                  ]}
                >
                  <HandCamera
                    onHand={recorder.onHand}
                    highlight={recorder.phase === 'recording' ? 'bad' : 'none'}
                    debug
                  >
                    {recorder.phase === 'countdown' ? (
                      <View style={styles.countdownOverlay} pointerEvents="none">
                        <Text style={styles.countdownNumber}>{recorder.countdown}</Text>
                      </View>
                    ) : null}
                    {recorder.phase === 'recording' ? (
                      <View style={styles.recBadge} pointerEvents="none">
                        <Text style={styles.recBadgeText}>{copy.contribute.recBadge}</Text>
                      </View>
                    ) : null}
                    {recorder.phase === 'recording' ? (
                      <View style={styles.recProgressTrack} pointerEvents="none">
                        <View
                          style={[
                            styles.recProgressFill,
                            { width: `${Math.round(recorder.progress * 100)}%` },
                          ]}
                        />
                      </View>
                    ) : null}
                  </HandCamera>
                </View>

                <View onLayout={(e) => setActionsHeight(e.nativeEvent.layout.height)}>
                  {reviewing ? null : (
                    <Text
                      style={[styles.liveLine, small ? styles.liveLineSmall : null]}
                    >
                      {liveText}
                    </Text>
                  )}
                  {isMotionLetter(letter) && !reviewing ? (
                    <Text style={styles.caption}>{copy.contribute.motionCaption(letter)}</Text>
                  ) : null}

                  {reviewing ? (
                    <View
                      style={[
                        styles.panel,
                        small ? styles.reviewPanelSmall : null,
                      ]}
                    >
                      <View style={styles.reviewHeader}>
                        <Text style={styles.panelTitle}>
                          {copy.contribute.framesCaptured(recorder.frames.length)}
                        </Text>
                        {recorder.simulated ? (
                          <View style={styles.simTag}>
                            <Text style={styles.simTagText}>{copy.contribute.simulatedTag}</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.panelLine}>{thoughtText}</Text>
                      <TextInput
                        value={note}
                        onChangeText={setNote}
                        placeholder={copy.contribute.notePlaceholder}
                        placeholderTextColor={colors.inkSoft}
                        accessibilityLabel={copy.contribute.notePlaceholder}
                        maxLength={SAMPLE_LIMITS.maxNote}
                        style={styles.noteInput}
                      />
                      <View style={styles.buttonRow}>
                        <Tappable
                          onPress={() => {
                            void handleSaveTake();
                          }}
                          disabled={saving}
                          accessibilityRole="button"
                          accessibilityState={{ disabled: saving }}
                          style={[
                            styles.primaryButton,
                            styles.flexButton,
                            small ? styles.reviewButtonSmall : null,
                            saving ? styles.primaryButtonDisabled : null,
                          ]}
                        >
                          <Text style={styles.primaryButtonText}>{copy.contribute.saveTake}</Text>
                        </Tappable>
                        <Tappable
                          onPress={() => recorder.discard()}
                          accessibilityRole="button"
                          style={[
                            styles.secondaryButton,
                            styles.flexButton,
                            small ? styles.reviewButtonSmall : null,
                          ]}
                        >
                          <Text style={styles.secondaryButtonText}>{copy.contribute.discard}</Text>
                        </Tappable>
                      </View>
                    </View>
                  ) : (
                    <Tappable
                      onPress={() => {
                        setStatus(null);
                        recorder.start(isMotionLetter(letter) ? SAMPLE_LIMITS.motionTakeMs : undefined);
                      }}
                      disabled={busy}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: busy }}
                      style={[
                        styles.primaryButton,
                        small ? styles.recordButtonSmall : null,
                        busy ? styles.primaryButtonDisabled : null,
                      ]}
                    >
                      <Text style={styles.primaryButtonText}>
                        {busy
                          ? copy.contribute.recording
                          : label === 'not-sign'
                            ? copy.contribute.recordNonSign(letter)
                            : copy.contribute.recordLetter(letter)}
                      </Text>
                    </Tappable>
                  )}
                </View>
              </View>
            </View>

            {label === 'not-sign' ? (
              <Text style={styles.caption}>{copy.contribute.notSignTip}</Text>
            ) : null}
            <Text style={styles.caption}>{copy.contribute.unrecognizedTip}</Text>
            <Text style={styles.caption}>{copy.contribute.noCameraTip}</Text>

            <View style={styles.panel}>
              <Text style={styles.panelTitle}>{copy.contribute.thisSession(sessionTotal)}</Text>
              {sessionEntries.length > 0 ? (
                <Text style={styles.sessionLine}>
                  {sessionEntries.map(([l, count]) => `${l} ×${count}`).join('  ')}
                </Text>
              ) : (
                <Text style={styles.caption}>{copy.contribute.noTakesYet}</Text>
              )}
              <Text style={styles.sessionLine}>
                {copy.contribute.savedOnDevice(localTakes.length)}
              </Text>
              <View style={styles.buttonRow}>
                <Tappable
                  onPress={() => downloadTakesJson(localTakes)}
                  accessibilityRole="button"
                  style={[styles.secondaryButton, styles.flexButton]}
                >
                  <Text style={styles.secondaryButtonText}>{copy.contribute.downloadTakes}</Text>
                </Tappable>
                <Tappable
                  onPress={handleClearLocal}
                  accessibilityRole="button"
                  style={[styles.secondaryButton, styles.flexButton]}
                >
                  <Text style={styles.secondaryButtonText}>{copy.contribute.clear}</Text>
                </Tappable>
              </View>
            </View>
          </View>
        )}
      </View>
    </PageScroll>
  );
}

/* Selected pills and letters are ink with white text, like the selected story tab. */
const selectable = {
  backgroundColor: colors.card,
  borderWidth: 2,
  borderColor: colors.lineStrong,
} as const;
const selected = { backgroundColor: colors.ink, borderColor: colors.ink } as const;

const styles = StyleSheet.create({
  scrollContent: {
    alignItems: 'center',
    padding: layout.pagePad,
    paddingBottom: space.xxxl,
  },
  scrollContentSmall: { padding: 10, paddingBottom: space.md },
  page: { width: '100%', maxWidth: 720, gap: space.lg },
  pageWide: { maxWidth: 1080 },
  card: { ...cardStyle, padding: space.xl },
  cardSmall: { padding: 14 },

  /* Capture blocks */
  blocksRow: {
    flexDirection: 'row',
    gap: space.xxl,
    alignItems: 'flex-start',
  },
  pickBlockWide: { flex: 1, minWidth: 0 },

  /* Intro */
  title: {
    fontSize: fontSize.h1,
    fontWeight: fontWeight.black,
    color: colors.ink,
    marginBottom: space.sm,
  },
  titleSmall: { fontSize: fontSize.h2, marginBottom: 6 },
  paragraph: { fontSize: fontSize.md, color: colors.ink, lineHeight: lineHeight.md },
  paragraphSmall: { lineHeight: 21 },
  subheading: {
    fontSize: fontSize.lg,
    fontWeight: fontWeight.black,
    color: colors.ink,
    marginTop: space.xl,
    marginBottom: space.sm,
  },
  subheadingSmall: { marginTop: 10, marginBottom: space.xs },
  bulletList: { gap: space.xs },
  bullet: { fontSize: fontSize.sm, color: colors.ink, lineHeight: lineHeight.sm },
  privacyLine: {
    fontSize: fontSize.sm,
    fontWeight: fontWeight.medium,
    color: colors.tealDeep,
    marginTop: space.sm,
  },
  question: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.ink,
    marginTop: space.xl,
    marginBottom: space.sm,
  },
  questionIntroSmall: { marginTop: space.md, marginBottom: 6 },
  questionCaptureSmall: { marginTop: 10, marginBottom: 6 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  pillRowTight: { gap: space.xs, flexWrap: 'nowrap' },
  pill: {
    ...selectable,
    borderColor: colors.yellow,
    borderRadius: radius.pill,
    minHeight: layout.hit,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  pillSmall: { paddingHorizontal: 6 },
  pillSelected: selected,
  pillText: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.ink },
  pillTextSmall: { fontSize: fontSize.xs },
  pillTextSelected: { color: colors.onDark },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    minHeight: layout.hit,
    gap: 10,
  },
  consentRowSmall: { marginTop: space.sm },
  checkbox: {
    ...selectable,
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: selected,
  checkboxMark: { color: colors.onDark, fontSize: fontSize.sm, fontWeight: fontWeight.black, lineHeight: 16 },
  consentText: { flex: 1, fontSize: fontSize.sm, fontWeight: fontWeight.medium, color: colors.ink },

  /* Buttons: the same look as ui/Button, kept as styles for the tuned small-phone margins */
  primaryButton: {
    backgroundColor: colors.teal,
    borderRadius: radius.xl,
    minHeight: layout.button,
    paddingVertical: space.sm,
    paddingHorizontal: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.lg,
  },
  primaryButtonSmall: { marginTop: 10 },
  recordButtonSmall: { marginTop: space.sm },
  reviewButtonSmall: { marginTop: space.sm },
  primaryButtonDisabled: { backgroundColor: colors.disabled },
  primaryButtonText: {
    color: colors.ink,
    fontSize: fontSize.md,
    fontWeight: fontWeight.black,
    textAlign: 'center',
  },
  secondaryButton: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.yellow,
    minHeight: layout.button,
    paddingVertical: space.sm,
    paddingHorizontal: space.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.lg,
  },
  secondaryButtonText: {
    color: colors.ink,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.bold,
    textAlign: 'center',
  },
  buttonRow: { flexDirection: 'row', gap: 10 },
  flexButton: { flex: 1 },

  /* Capture header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    marginBottom: space.md,
  },
  headerTitle: { flex: 1, fontSize: fontSize.lg, fontWeight: fontWeight.black, color: colors.ink },
  headerTitleSmall: { fontSize: fontSize.md, marginBottom: space.sm },
  linkButtonWrap: { paddingVertical: 14, marginVertical: -10, paddingHorizontal: space.xs },
  linkButton: { ...linkStyle },

  /* Banner */
  banner: {
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: space.md,
    marginBottom: space.md,
  },
  bannerError: { backgroundColor: colors.coralTint },
  bannerSuccess: { backgroundColor: colors.tealTint },
  bannerInfo: { backgroundColor: colors.yellowSoft },
  bannerText: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, color: colors.ink },

  /* Letter picker */
  letterGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  letterGridSmall: { gap: 3, justifyContent: 'flex-start' },
  letterButton: {
    ...selectable,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    width: layout.hit,
    height: layout.hit,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterButtonSelected: selected,
  letterButtonText: { fontSize: fontSize.lg, fontWeight: fontWeight.black, color: colors.ink },
  letterButtonTextSelected: { color: colors.onDark },
  letterBadge: {
    position: 'absolute',
    top: 1,
    right: 3,
    fontSize: fontSize.micro,
    fontWeight: fontWeight.black,
    color: colors.tealDeep,
  },
  letterBadgeSelected: { color: colors.onDark },
  caption: { fontSize: fontSize.sm, color: colors.inkSoft, marginTop: space.sm, lineHeight: lineHeight.sm },

  /* Camera */
  cameraWrap: { marginTop: space.lg },
  cameraWrapSmall: { marginTop: 10 },
  countdownOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownNumber: {
    fontSize: fontSize.jumbo,
    fontWeight: fontWeight.black,
    color: colors.onDark,
    textShadowColor: colors.glass,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  recBadge: {
    position: 'absolute',
    top: space.md,
    right: space.md,
    backgroundColor: colors.nightDeep,
    borderWidth: 2,
    borderColor: colors.recording,
    borderRadius: radius.pill,
    paddingVertical: space.xs,
    paddingHorizontal: 10,
  },
  recBadgeText: { color: colors.onDark, fontSize: fontSize.xs, fontWeight: fontWeight.black },
  recProgressTrack: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    bottom: space.md,
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.trackOnDark,
    overflow: 'hidden',
  },
  recProgressFill: { height: 8, borderRadius: radius.pill, backgroundColor: colors.coral },
  liveLine: {
    fontSize: fontSize.md,
    fontWeight: fontWeight.bold,
    color: colors.ink,
    marginTop: space.md,
  },
  liveLineSmall: { marginTop: space.sm, fontSize: fontSize.sm },

  /* Panels */
  panel: {
    marginTop: space.lg,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
    borderWidth: 2,
    borderColor: colors.line,
  },
  reviewPanelSmall: { marginTop: space.sm, padding: 10 },
  panelTitle: { fontSize: fontSize.md, fontWeight: fontWeight.black, color: colors.ink },
  panelLine: { fontSize: fontSize.sm, color: colors.ink, marginTop: space.sm },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  simTag: {
    backgroundColor: colors.yellowSoft,
    borderRadius: radius.pill,
    paddingVertical: space.xxs,
    paddingHorizontal: space.sm,
  },
  simTagText: { fontSize: fontSize.micro, fontWeight: fontWeight.bold, color: colors.inkSoft },
  noteInput: {
    marginTop: space.md,
    borderWidth: 2,
    borderColor: colors.lineStrong,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    minHeight: layout.hit,
    paddingVertical: 10,
    paddingHorizontal: space.md,
    // 16px or larger stops iOS Safari zooming in on focus.
    fontSize: fontSize.md,
    color: colors.ink,
  },
  sessionLine: { fontSize: fontSize.sm, color: colors.inkSoft, marginTop: 6 },
});
