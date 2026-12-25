/**
 * True when a key press belongs to something other than the game: the player
 * is typing in a text field, or holding a modifier for a browser shortcut
 * (Cmd+A, Ctrl+C). Every window-level key handler checks this first, so
 * typing feedback never signs letters behind the form.
 */
export function isTypingKey(e: KeyboardEvent): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey) return true;
  const target = e.target as HTMLElement | null;
  if (!target || typeof target.tagName !== 'string') return false;
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable === true;
}
