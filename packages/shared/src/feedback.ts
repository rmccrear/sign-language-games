import { CONTROL_CHARS, isRecord } from './guards';

/** Longest message the feedback form accepts. */
export const FEEDBACK_MAX_LENGTH = 2000;

export interface Feedback {
  message: string;
  /** Path of the screen it was sent from, such as "/story". */
  page: string;
}

const ALL_CONTROL_CHARS = new RegExp(CONTROL_CHARS.source, 'g');

/** A screen path such as "/story" or "/practice/A": nothing else is stored. */
const PAGE_PATTERN = /^\/[A-Za-z0-9/_\-[\].]{0,99}$/;

/** Cleans up a feedback submission, or returns null when there is no usable message. */
export function parseFeedback(body: unknown): Feedback | null {
  if (!isRecord(body)) return null;
  const { message, page } = body;
  if (typeof message !== 'string') return null;
  const text = message.replace(ALL_CONTROL_CHARS, '').trim();
  if (text.length === 0 || text.length > FEEDBACK_MAX_LENGTH) return null;
  return { message: text, page: typeof page === 'string' && PAGE_PATTERN.test(page) ? page : '' };
}
