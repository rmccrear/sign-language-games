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

const FLUENCY_LABELS: Record<SignerFluency, string> = {
  fluent: 'Deaf or fluent signer',
  teacher: 'ASL teacher or interpreter',
  learning: 'Still learning',
};

const FLUENCY_ORDER: readonly SignerFluency[] = ['fluent', 'teacher', 'learning'];

const HAND_LABELS: Record<DominantHand, string> = {
  right: 'Right',
  left: 'Left',
};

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
        text: 'Too few frames with a visible hand, try again',
      });
      return;
    }

    setSaving(true);
    setLocalTakes(addLocalTake(take));

    const result = await submitTake(take);
    if (result.ok) {
      setStatus({ kind: 'success', text: 'Sent ✓' });
    } else {
      setStatus({
        kind: 'info',
        text: `Saved on this device only (${result.error})`,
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
            <Text style={styles.title}>Loading…</Text>
          </View>
        </View>
      </PageScroll>
    );
  }

  const contributingAs =
    profile.fluency !== undefined ? FLUENCY_LABELS[profile.fluency] : 'signer';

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
      ? `App thinks: ${topLive.letter} ${Math.round(topLive.score * 100)}%`
      : 'App thinks: —';

  const thoughtText =
    thoughtSummary === null
      ? 'App thought: nothing'
      : `App thought: ${thoughtSummary.letter} in ${thoughtSummary.count} of ${recorder.frames.length} frames`;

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
              Help improve Sign Language Games!
            </Text>
            <Text
              style={[styles.paragraph, small ? styles.paragraphSmall : null]}
            >
              We are teaching the app to recognize fingerspelling from real signers. You
              record a few letters on your webcam (about 2 seconds each,
              or 4 for J and Z).
            </Text>

            <Text
              style={[styles.subheading, small ? styles.subheadingSmall : null]}
              role="heading"
              aria-level={2}
            >
              What we save
            </Text>
            <View style={styles.bulletList}>
              <Text style={styles.bullet}>
                • The positions of 21 points on your hand for each video frame
              </Text>
              <Text style={styles.bullet}>
                • The letter and label you choose, your answers below, and a random anonymous id
              </Text>
            </View>
            <Text style={styles.privacyLine}>
              We never save video, photos, your name or your email. You can download your own takes at any time.
            </Text>

            <Text
              style={[styles.question, small ? styles.questionIntroSmall : null]}
            >
              How do you sign?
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
              Which hand do you fingerspell with?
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
              <Text style={styles.consentText}>
                I agree to share hand-point data to help improve the app.
              </Text>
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
              <Text style={styles.primaryButtonText}>Start contributing</Text>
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
                  {small && status !== null ? status.text : `Contributing as ${contributingAs}`}
                </Text>
                <Tappable
                  onPress={() => setStep('intro')}
                  accessibilityRole="button"
                  style={styles.linkButtonWrap}
                >
                  <Text style={styles.linkButton}>Edit my info</Text>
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
                        accessibilityLabel={`Letter ${l}${recognized ? '' : ', not read by the app yet'}`}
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
                  What kind of example is this?
                </Text>
                <View
                  style={[styles.pillRow, small ? styles.pillRowTight : null]}
                >
                  <Pill
                    small={small}
                    label="Good example"
                    selected={label === 'good'}
                    onPress={() => setLabel('good')}
                  />
                  <Pill
                    small={small}
                    label="Common mistake"
                    selected={label === 'mistake'}
                    onPress={() => setLabel('mistake')}
                  />
                  <Pill
                    small={small}
                    label="Not a sign"
                    selected={label === 'not-sign'}
                    onPress={() => setLabel('not-sign')}
                  />
                </View>
                {label === 'mistake' && !reviewing ? (
                  <Text style={styles.caption}>
                    Show a mistake learners often make for this letter.
                  </Text>
                ) : null}
                {label === 'not-sign' && !reviewing ? (
                  <Text style={styles.caption}>
                    Show a hand that should NOT count as any letter: resting, half-formed,
                    or moving between two letters. The letter above is just the closest one.
                  </Text>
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
                        <Text style={styles.recBadgeText}>● REC</Text>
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
                    <Text style={styles.caption}>
                      {letter} moves: hold the start shape still, draw the letter once, then stop.
                    </Text>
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
                          {`${recorder.frames.length} frames captured`}
                        </Text>
                        {recorder.simulated ? (
                          <View style={styles.simTag}>
                            <Text style={styles.simTagText}>simulated</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.panelLine}>{thoughtText}</Text>
                      <TextInput
                        value={note}
                        onChangeText={setNote}
                        placeholder="Note (optional)"
                        placeholderTextColor={colors.inkSoft}
                        accessibilityLabel="Note (optional)"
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
                          <Text style={styles.primaryButtonText}>Save take</Text>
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
                          <Text style={styles.secondaryButtonText}>Discard</Text>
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
                        {busy ? 'Recording…' : label === 'not-sign' ? `Record not-a-sign (near ${letter})` : `Record letter ${letter}`}
                      </Text>
                    </Tappable>
                  )}
                </View>
              </View>
            </View>

            {label === 'not-sign' ? (
              <Text style={styles.caption}>
                Not a sign: try moving into and out of the letter you picked. If the app
                confirms a letter, that&apos;s a false positive we can fix.
              </Text>
            ) : null}
            <Text style={styles.caption}>
              Letters without ✓ are ones the app can&apos;t read yet; your examples help
              teach it.
            </Text>
            <Text style={styles.caption}>
              No camera? Hold A, B, C or D on your keyboard to simulate a hand (for
              testing).
            </Text>

            <View style={styles.panel}>
              <Text style={styles.panelTitle}>{`This session: ${sessionTotal} takes`}</Text>
              {sessionEntries.length > 0 ? (
                <Text style={styles.sessionLine}>
                  {sessionEntries.map(([l, count]) => `${l} ×${count}`).join('  ')}
                </Text>
              ) : (
                <Text style={styles.caption}>No takes yet this session.</Text>
              )}
              <Text style={styles.sessionLine}>
                {`Saved on this device: ${localTakes.length}`}
              </Text>
              <View style={styles.buttonRow}>
                <Tappable
                  onPress={() => downloadTakesJson(localTakes)}
                  accessibilityRole="button"
                  style={[styles.secondaryButton, styles.flexButton]}
                >
                  <Text style={styles.secondaryButtonText}>
                    Download my takes (JSON)
                  </Text>
                </Tappable>
                <Tappable
                  onPress={handleClearLocal}
                  accessibilityRole="button"
                  style={[styles.secondaryButton, styles.flexButton]}
                >
                  <Text style={styles.secondaryButtonText}>Clear</Text>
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
