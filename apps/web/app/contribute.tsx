import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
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

function Pill({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.pill, selected ? styles.pillSelected : null]}
    >
      <Text style={[styles.pillText, selected ? styles.pillTextSelected : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function ContributeScreen() {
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
      <PageScroll contentContainerStyle={styles.scrollContent}>
        <View style={styles.page}>
          <View style={styles.card}>
            <Text style={styles.title}>Loading…</Text>
          </View>
        </View>
      </PageScroll>
    );
  }

  const contributingAs =
    profile.fluency !== undefined ? FLUENCY_LABELS[profile.fluency] : 'signer';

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
    <PageScroll contentContainerStyle={styles.scrollContent}>
      <View style={styles.page}>
        {step === 'intro' ? (
          <View style={styles.card}>
            <Text style={styles.title}>Help improve Sign Language Games!</Text>
            <Text style={styles.paragraph}>
              We are teaching the app to recognize fingerspelling from real signers. You
              record a few letters on your webcam (about 2 seconds each,
              or 4 for J and Z).
            </Text>

            <Text style={styles.subheading}>What we save</Text>
            <View style={styles.bulletList}>
              <Text style={styles.bullet}>
                • The positions of 21 points on your hand for each video frame
              </Text>
              <Text style={styles.bullet}>• The letter and label you choose</Text>
              <Text style={styles.bullet}>• Your answers below</Text>
              <Text style={styles.bullet}>• A random anonymous id</Text>
            </View>
            <Text style={styles.privacyLine}>
              We never save video, photos, your name or your email.
            </Text>
            <Text style={styles.privacyLine}>
              You can download your own takes at any time.
            </Text>

            <Text style={styles.question}>How do you sign?</Text>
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

            <Text style={styles.question}>Which hand do you fingerspell with?</Text>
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

            <Pressable
              onPress={() => setConsent((c) => !c)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: consent }}
              style={styles.consentRow}
            >
              <View style={[styles.checkbox, consent ? styles.checkboxChecked : null]}>
                {consent ? <Text style={styles.checkboxMark}>✓</Text> : null}
              </View>
              <Text style={styles.consentText}>
                I agree to share hand-point data to help improve the app.
              </Text>
            </Pressable>

            <Pressable
              onPress={handleStartContributing}
              disabled={!consent}
              accessibilityRole="button"
              accessibilityState={{ disabled: !consent }}
              style={[
                styles.primaryButton,
                !consent ? styles.primaryButtonDisabled : null,
              ]}
            >
              <Text style={styles.primaryButtonText}>Start contributing</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.headerRow}>
              <Text style={styles.headerTitle}>{`Contributing as ${contributingAs}`}</Text>
              <Pressable
                onPress={() => setStep('intro')}
                accessibilityRole="button"
                style={styles.linkButtonWrap}
              >
                <Text style={styles.linkButton}>Edit my info</Text>
              </Pressable>
            </View>

            {status !== null ? (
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
                <Text style={styles.bannerText}>{status.text}</Text>
              </View>
            ) : null}

            <View style={styles.letterGrid}>
              {ALL_LETTERS.map((l) => {
                const selected = l === letter;
                const recognized = RECOGNIZED.has(l);
                return (
                  <Pressable
                    key={l}
                    onPress={() => setLetter(l)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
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
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.caption}>
              Letters without ✓ are ones the app can&apos;t read yet; your examples help
              teach it.
            </Text>

            <Text style={styles.question}>What kind of example is this?</Text>
            <View style={styles.pillRow}>
              <Pill
                label="Good example"
                selected={label === 'good'}
                onPress={() => setLabel('good')}
              />
              <Pill
                label="Common mistake"
                selected={label === 'mistake'}
                onPress={() => setLabel('mistake')}
              />
              <Pill
                label="Not a sign"
                selected={label === 'not-sign'}
                onPress={() => setLabel('not-sign')}
              />
            </View>
            {label === 'mistake' ? (
              <Text style={styles.caption}>
                Show a mistake learners often make for this letter.
              </Text>
            ) : null}
            {label === 'not-sign' ? (
              <Text style={styles.caption}>
                Show a hand that should NOT count as any letter: resting, half-formed,
                or moving between two letters (try moving into and out of the letter
                above). The letter is just the closest one. If the app confirms a
                letter, that&apos;s a false positive we can fix.
              </Text>
            ) : null}

            <View style={styles.cameraWrap}>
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

            <Text style={styles.liveLine}>{liveText}</Text>
            {isMotionLetter(letter) ? (
              <Text style={styles.caption}>
                {letter} moves: hold the start shape still, draw the letter once, then stop.
              </Text>
            ) : null}
            <Text style={styles.caption}>
              No camera? Hold A, B, C or D on your keyboard to simulate a hand (for
              testing).
            </Text>

            <Pressable
              onPress={() => {
                setStatus(null);
                recorder.start(isMotionLetter(letter) ? SAMPLE_LIMITS.motionTakeMs : undefined);
              }}
              disabled={busy}
              accessibilityRole="button"
              accessibilityState={{ disabled: busy }}
              style={[
                styles.primaryButton,
                busy ? styles.primaryButtonDisabled : null,
              ]}
            >
              <Text style={styles.primaryButtonText}>
                {busy ? 'Recording…' : label === 'not-sign' ? `Record not-a-sign (near ${letter})` : `Record letter ${letter}`}
              </Text>
            </Pressable>

            {recorder.phase === 'review' ? (
              <View style={styles.panel}>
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
                  placeholderTextColor="#B0A99F"
                  maxLength={SAMPLE_LIMITS.maxNote}
                  style={styles.noteInput}
                />
                <View style={styles.buttonRow}>
                  <Pressable
                    onPress={() => {
                      void handleSaveTake();
                    }}
                    disabled={saving}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: saving }}
                    style={[
                      styles.primaryButton,
                      styles.flexButton,
                      saving ? styles.primaryButtonDisabled : null,
                    ]}
                  >
                    <Text style={styles.primaryButtonText}>Save take</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => recorder.discard()}
                    accessibilityRole="button"
                    style={[styles.secondaryButton, styles.flexButton]}
                  >
                    <Text style={styles.secondaryButtonText}>Discard</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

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
                <Pressable
                  onPress={() => downloadTakesJson(localTakes)}
                  accessibilityRole="button"
                  style={[styles.secondaryButton, styles.flexButton]}
                >
                  <Text style={styles.secondaryButtonText}>
                    Download my takes (JSON)
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handleClearLocal}
                  accessibilityRole="button"
                  style={[styles.secondaryButton, styles.flexButton]}
                >
                  <Text style={styles.secondaryButtonText}>Clear</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      </View>
    </PageScroll>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    alignItems: 'center',
    padding: 20,
    paddingBottom: 32,
  },
  page: { width: '100%', maxWidth: 720, gap: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },

  /* Intro */
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: '#2B2D42',
    marginBottom: 10,
  },
  paragraph: { fontSize: 15, color: '#2B2D42', lineHeight: 22 },
  subheading: {
    fontSize: 17,
    fontWeight: '900',
    color: '#2B2D42',
    marginTop: 18,
    marginBottom: 8,
  },
  bulletList: { gap: 4 },
  bullet: { fontSize: 14, color: '#2B2D42', lineHeight: 20 },
  privacyLine: {
    fontSize: 14,
    fontWeight: '700',
    color: '#17746C',
    marginTop: 8,
  },
  question: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2B2D42',
    marginTop: 18,
    marginBottom: 8,
  },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#F0E6D2',
    backgroundColor: '#FFF9EC',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  pillSelected: { backgroundColor: '#3A86FF', borderColor: '#3A86FF' },
  pillText: { fontSize: 14, fontWeight: '700', color: '#2B2D42' },
  pillTextSelected: { color: '#FFFFFF' },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    minHeight: 44,
    gap: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#B0A99F',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: '#2EC4B6', borderColor: '#2EC4B6' },
  checkboxMark: { color: '#FFFFFF', fontSize: 14, fontWeight: '900', lineHeight: 16 },
  consentText: { flex: 1, fontSize: 14, fontWeight: '700', color: '#2B2D42' },

  /* Buttons */
  primaryButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 999,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  primaryButtonDisabled: { backgroundColor: '#D9D2C6' },
  primaryButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  secondaryButton: {
    backgroundColor: '#FFF9EC',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#F0E6D2',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  secondaryButtonText: { color: '#2B2D42', fontSize: 14, fontWeight: '800' },
  buttonRow: { flexDirection: 'row', gap: 10 },
  flexButton: { flex: 1 },

  /* Capture header */
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '900', color: '#2B2D42' },
  linkButtonWrap: { paddingVertical: 14, marginVertical: -10, paddingHorizontal: 4 },
  linkButton: {
    fontSize: 14,
    fontWeight: '800',
    color: '#3A86FF',
    textDecorationLine: 'underline',
  },

  /* Banner */
  banner: {
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  bannerError: { backgroundColor: '#FFE3E0' },
  bannerSuccess: { backgroundColor: '#DFF7F3' },
  bannerInfo: { backgroundColor: '#FFE8A3' },
  bannerText: { fontSize: 13, fontWeight: '800', color: '#2B2D42' },

  /* Letter picker */
  letterGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  letterButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFF9EC',
    borderWidth: 2,
    borderColor: '#F0E6D2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterButtonSelected: { backgroundColor: '#FF6B6B', borderColor: '#FF6B6B' },
  letterButtonText: { fontSize: 17, fontWeight: '900', color: '#2B2D42' },
  letterButtonTextSelected: { color: '#FFFFFF' },
  letterBadge: {
    position: 'absolute',
    top: 1,
    right: 3,
    fontSize: 10,
    fontWeight: '900',
    color: '#2EC4B6',
  },
  letterBadgeSelected: { color: '#FFFFFF' },
  caption: { fontSize: 13, color: '#7A6A55', marginTop: 8, lineHeight: 18 },

  /* Camera */
  cameraWrap: { marginTop: 16 },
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
    fontSize: 96,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  recBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#FF3B30',
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  recBadgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  recProgressTrack: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    overflow: 'hidden',
  },
  recProgressFill: { height: 8, borderRadius: 4, backgroundColor: '#FF6B6B' },
  liveLine: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2B2D42',
    marginTop: 12,
  },

  /* Panels */
  panel: {
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#FFF9EC',
    borderWidth: 2,
    borderColor: '#F0E6D2',
  },
  panelTitle: { fontSize: 15, fontWeight: '900', color: '#2B2D42' },
  panelLine: { fontSize: 14, color: '#2B2D42', marginTop: 8 },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  simTag: {
    backgroundColor: '#FFE8A3',
    borderRadius: 999,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  simTagText: { fontSize: 11, fontWeight: '800', color: '#7A6A55' },
  noteInput: {
    marginTop: 12,
    borderWidth: 2,
    borderColor: '#F0E6D2',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#2B2D42',
  },
  sessionLine: { fontSize: 14, color: '#7A6A55', marginTop: 6 },
});
