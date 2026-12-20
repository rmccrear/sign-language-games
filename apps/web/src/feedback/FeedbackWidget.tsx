import { FEEDBACK_MAX_LENGTH, type Feedback } from '@sign-language-games/shared';
import { usePathname } from 'expo-router';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';

import { postJSON } from '../lib/api';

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
        <View style={[styles.corner, styles.panel, { width: Math.min(320, width - 32) }]}>
          <View style={styles.header}>
            <Text style={styles.title}>{status === 'sent' ? 'Thank you! 💛' : 'Send feedback'}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close feedback"
              onPress={close}
              hitSlop={10}
              style={styles.closeButton}
            >
              <Text style={styles.close}>✕</Text>
            </Pressable>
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
                placeholderTextColor="#8A7F70"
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
              <Pressable
                accessibilityRole="button"
                disabled={!canSend}
                onPress={() => void send()}
                style={[styles.send, !canSend && styles.sendDisabled]}
              >
                <Text style={styles.sendText}>{status === 'sending' ? 'Sending…' : 'Send'}</Text>
              </Pressable>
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
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Send feedback"
      onPress={ctx.toggle}
      style={styles.headerButton}
    >
      <Text style={styles.headerButtonText}>{width < 760 ? '💬' : '💬 Feedback'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
    right: 16,
    top: 72,
    zIndex: 20,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  headerButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 8,
    backgroundColor: 'transparent',
  },
  headerButtonText: { color: '#2B2D42', fontSize: 15, fontWeight: '800' },
  panel: {
    backgroundColor: '#FFFFFF',
    borderColor: '#F0E4CC',
    borderRadius: 20,
    borderWidth: 2,
    gap: 10,
    padding: 16,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#2B2D42', fontSize: 18, fontWeight: '900' },
  closeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    margin: -10,
  },
  close: { color: '#8A7F70', fontSize: 18, fontWeight: '800' },
  input: {
    borderColor: '#F0E4CC',
    borderRadius: 12,
    borderWidth: 2,
    color: '#2B2D42',
    // 16px or larger stops iOS Safari zooming in on focus.
    fontSize: 16,
    minHeight: 100,
    padding: 10,
    textAlignVertical: 'top',
  },
  note: { color: '#8A7F70', fontSize: 12, fontWeight: '700' },
  error: { color: '#C0392B', fontSize: 13, fontWeight: '800' },
  send: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3A86FF',
    borderRadius: 14,
    minHeight: 44,
    paddingVertical: 12,
  },
  sendDisabled: { opacity: 0.45 },
  sendText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
});
