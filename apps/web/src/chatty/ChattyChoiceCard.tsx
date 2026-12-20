import { splitCue, type StoryChoiceId } from '@sign-language-games/shared';
import type { ChattyChoice, ChattyMove } from '@sign-language-games/shared/chatty';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SignImage } from '../lib/SignImage';
import { SIGN_ASPECT, fitSign } from '../lib/signImages';

const COLORS = {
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

const MOVE_TAGS: Record<ChattyMove, string> = {
  plot: '📖 story',
  chat: '💬 chat',
  explore: '🔎 explore',
  travel: '🧭 travel',
};

/** One of the four choices, copied from the letters-mode card in Sign Stories. */
export function ChattyChoiceCard(props: {
  choice: ChattyChoice;
  phase: 1 | 2;
  peeked: boolean;
  onPeek: () => void;
  reading: boolean;
  active: boolean;
  holdProgress: number;
  narrow: boolean;
  onChoose: () => void;
}) {
  const { choice } = props;
  const id = choice.id;
  const accent = ACCENTS[id];
  const darkBadge = id === 'D';
  const tagColor = darkBadge ? COLORS.ink : accent;
  const tagBg = darkBadge ? '#FFF3D0' : `${accent}1A`;
  const showPicture = props.phase === 1 || props.peeked;
  const cue = choice.cue ? splitCue(choice.text, choice.cue) : null;
  const pictureSize = props.narrow
    ? fitSign(id, 60, 56)
    : { height: 64, width: 64 * SIGN_ASPECT[id] };
  const holdWidth = `${Math.round(Math.min(1, Math.max(0, props.holdProgress)) * 100)}%` as `${number}%`;

  return (
    <View
      style={[
        styles.choiceCard,
        { borderColor: props.active ? accent : COLORS.border },
        props.active && styles.choiceCardActive,
      ]}
    >
      <View
        pointerEvents={props.reading ? 'none' : 'auto'}
        style={[
          styles.signKey,
          props.narrow && styles.signKeyNarrow,
          props.reading && styles.signHidden,
        ]}
      >
        {showPicture ? (
          <SignImage letter={id} width={pictureSize.width} height={pictureSize.height} />
        ) : (
          <View style={[styles.memoryBox, { backgroundColor: `${accent}1A` }]}>
            <Text style={[styles.memoryLetter, { color: darkBadge ? COLORS.ink : accent }]}>
              {id}
            </Text>
          </View>
        )}
        <View style={[styles.signPill, { backgroundColor: accent }]}>
          <Text style={[styles.signPillText, darkBadge && { color: COLORS.ink }]}>
            {`Sign ${id}`}
          </Text>
        </View>
        {props.phase === 2 && !props.peeked ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Show the ${id} handshape picture`}
            onPress={props.onPeek}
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
            props.reading && styles.signHidden,
          ]}
        >
          {props.phase === 1 ? `✋ Sign ${id} to…` : `🧠 Sign ${id} from memory to…`}
        </Text>

        <Text style={styles.choiceText}>
          {cue ? (
            <>
              {cue.before}
              <Text style={[styles.cueWord, { color: tagColor, backgroundColor: tagBg }]}>
                <Text style={styles.cueLetter}>{cue.match.charAt(0)}</Text>
                {cue.match.slice(1)}
              </Text>
              {cue.after}
            </>
          ) : (
            choice.text
          )}
        </Text>

        <View style={styles.tagRow}>
          <View style={[styles.tag, { backgroundColor: tagBg }]}>
            <Text style={[styles.tagText, { color: tagColor }]}>
              {`${cue ? `${id} for ${cue.match} · ` : ''}${MOVE_TAGS[choice.move]}`}
            </Text>
          </View>
        </View>

        {props.active ? (
          <>
            <View style={styles.holdTrack}>
              <View
                style={[styles.holdFill, { width: holdWidth, backgroundColor: accent }]}
              />
            </View>
            <Text style={[styles.holdLabel, { color: darkBadge ? COLORS.ink : accent }]}>
              Hold it…
            </Text>
          </>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Choose ${id} without signing: ${choice.text}`}
          onPress={props.onChoose}
          pointerEvents={props.reading ? 'none' : 'auto'}
          style={styles.tapLink}
        >
          <Text style={styles.tapLink}>or tap to choose</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  // Keeps its space, so the cards do not jump when the signs appear.
  signHidden: { opacity: 0 },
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
  cueWord: { fontWeight: '900', borderRadius: 6 },
  cueLetter: { fontSize: 21, textDecorationLine: 'underline' },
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
});
