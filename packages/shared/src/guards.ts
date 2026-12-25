/** Narrows `unknown` to a plain object: not null, not an array. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Control characters other than tab and line feed. Stored text is read in a
 * terminal, where an escape sequence could rewrite what the reader sees.
 * Not global, so `.test()` keeps no state; build a global copy to replace.
 */
export const CONTROL_CHARS = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/;
