/** Longest message the feedback form accepts. */
export const FEEDBACK_MAX_LENGTH = 2000;

export interface Feedback {
  message: string;
  /** Path of the screen it was sent from, such as "/story". */
  page: string;
}

/**
 * Control characters other than tab and line feed. Messages are read in a
 * terminal, where an escape sequence could rewrite what the reader sees.
 */
const CONTROL_CHARS = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g;

/** A screen path such as "/story" or "/practice/A": nothing else is stored. */
const PAGE_PATTERN = /^\/[A-Za-z0-9/_\-[\].]{0,99}$/;

/** Cleans up a feedback submission, or returns null when there is no usable message. */
export function parseFeedback(body: unknown): Feedback | null {
  if (typeof body !== 'object' || body === null) return null;
  const { message, page } = body as Record<string, unknown>;
  if (typeof message !== 'string') return null;
  const text = message.replace(CONTROL_CHARS, '').trim();
  if (text.length === 0 || text.length > FEEDBACK_MAX_LENGTH) return null;
  return { message: text, page: typeof page === 'string' && PAGE_PATTERN.test(page) ? page : '' };
}
