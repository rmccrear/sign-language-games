import { FEEDBACK_MAX_LENGTH, type Feedback } from '@sign-language-games/shared';
import { usePathname } from 'expo-router';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';

import { postJSON } from '../lib/api';
import { Button } from '../ui/Button';
import { Tappable } from '../ui/Tappable';
import { colors, fontSize, fontWeight, layout, radius, shadow, space } from '../ui/theme';

type Status = 'editing' | 'sending' | 'sent' | 'failed';

type FeedbackCtx = { toggle: () => void };
const FeedbackContext = createContext<FeedbackCtx | null>(null);

/** Holds the feedback form state and renders the panel (anchored top right) when open. */
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const page = usePathname();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<Status>('editing');

  const canSend = message.trim().length > 0 && status !== 'sending';

  const send = async () => {
    if (!canSend) return;
    setStatus('sending');
    try {
      const body: Feedback = { message, page };
      await postJSON('/feedback', body);
      setMessage('');
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
  };

  // An unsent message is kept, so closing the form never loses it.
  const close = () => {
    setOpen(false);
    if (status !== 'sending') setStatus('editing');
  };

  const toggle = () => (open ? close() : setOpen(true));

  return (
    <FeedbackContext.Provider value={{ toggle }}>
      {children}
      {open ? (
        <View
          role="dialog"
          aria-label="Send feedback"
          style={[styles.corner, styles.panel, { width: Math.min(320, width - 32) }]}
        >
          <View style={styles.header}>
            <Text style={styles.title} role="heading" aria-level={2} accessibilityLiveRegion="polite">
              {status === 'sent' ? 'Thank you! 💛' : 'Send feedback'}
            </Text>
            <Tappable
              accessibilityRole="button"
              accessibilityLabel="Close feedback"
              onPress={close}
              style={styles.closeButton}
            >
              <Text style={styles.close}>✕</Text>
            </Tappable>
          </View>

          {status === 'sent' ? (
            <Text style={styles.note}>Your message was sent.</Text>
          ) : (
            <>
              <TextInput
                accessibilityLabel="Your feedback"
                autoFocus
                multiline
                editable={status !== 'sending'}
                maxLength={FEEDBACK_MAX_LENGTH}
                onChangeText={setMessage}
                placeholder="What do you like? What could be better?"
                placeholderTextColor={colors.inkSoft}
                style={styles.input}
                value={message}
              />
              <Text style={styles.note}>
                Anonymous: we only save your message and which screen you were on.
              </Text>
              {status === 'failed' ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  That did not send. Please try again in a minute.
                </Text>
              ) : null}
              <Button
                size="md"
                label={status === 'sending' ? 'Sending…' : 'Send'}
                disabled={!canSend}
                onPress={() => void send()}
              />
            </>
          )}
        </View>
      ) : null}
    </FeedbackContext.Provider>
  );
}

/** Header button that toggles the feedback panel; renders null outside the provider. */
export function FeedbackButton() {
  const ctx = useContext(FeedbackContext);
  const { width } = useWindowDimensions();
  if (!ctx) return null;
  return (
    <Tappable
      accessibilityRole="button"
      accessibilityLabel="Send feedback"
      onPress={ctx.toggle}
      style={styles.headerButton}
    >
      <Text style={styles.headerButtonText}>{width < 760 ? '💬' : '💬 Feedback'}</Text>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
    right: space.lg,
    top: 72,
    zIndex: 20,
    ...shadow.raised,
  },
  headerButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: layout.hit,
    minWidth: layout.hit,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
  },
  headerButtonText: { color: colors.ink, fontSize: fontSize.md, fontWeight: fontWeight.bold },
  panel: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: radius.xl,
    borderWidth: 2,
    gap: space.sm,
    padding: space.lg,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: colors.ink, fontSize: fontSize.lg, fontWeight: fontWeight.black },
  closeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: layout.hit,
    minWidth: layout.hit,
    margin: -space.sm,
    borderRadius: radius.pill,
  },
  close: { color: colors.ink, fontSize: fontSize.lg, fontWeight: fontWeight.bold },
  input: {
    borderColor: colors.lineStrong,
    borderRadius: radius.md,
    borderWidth: 2,
    color: colors.ink,
    // 16px or larger stops iOS Safari zooming in on focus.
    fontSize: fontSize.md,
    minHeight: 100,
    padding: space.sm,
    textAlignVertical: 'top',
  },
  note: { color: colors.inkSoft, fontSize: fontSize.xs, fontWeight: fontWeight.medium },
  error: { color: colors.coralDeep, fontSize: fontSize.sm, fontWeight: fontWeight.bold },
});
