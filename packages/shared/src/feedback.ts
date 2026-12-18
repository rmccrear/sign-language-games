/** Longest message the feedback form accepts. */
export const FEEDBACK_MAX_LENGTH = 2000;

export interface Feedback {
  message: string;
  /** Path of the screen it was sent from, such as "/story". */
  page: string;
}

/** Cleans up a feedback submission, or returns null when there is no usable message. */
export function parseFeedback(body: unknown): Feedback | null {
  if (typeof body !== 'object' || body === null) return null;
  const { message, page } = body as Record<string, unknown>;
  if (typeof message !== 'string') return null;
  const text = message.trim();
  if (text.length === 0 || text.length > FEEDBACK_MAX_LENGTH) return null;
  return { message: text, page: typeof page === 'string' ? page.slice(0, 100) : '' };
}
