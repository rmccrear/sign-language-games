import { describe, expect, test } from 'bun:test';
import { isTypingKey } from './keyboard';

const key = (target: unknown, modifiers: Partial<KeyboardEvent> = {}) =>
  ({ target, metaKey: false, ctrlKey: false, altKey: false, ...modifiers }) as KeyboardEvent;

describe('isTypingKey', () => {
  test('is true inside a text field or editable element', () => {
    expect(isTypingKey(key({ tagName: 'INPUT' }))).toBe(true);
    expect(isTypingKey(key({ tagName: 'TEXTAREA' }))).toBe(true);
    expect(isTypingKey(key({ tagName: 'DIV', isContentEditable: true }))).toBe(true);
  });

  test('is true for a browser shortcut', () => {
    expect(isTypingKey(key({ tagName: 'BODY' }, { metaKey: true }))).toBe(true);
    expect(isTypingKey(key({ tagName: 'BODY' }, { ctrlKey: true }))).toBe(true);
    expect(isTypingKey(key({ tagName: 'BODY' }, { altKey: true }))).toBe(true);
  });

  test('is false for a plain key on the page', () => {
    expect(isTypingKey(key({ tagName: 'BODY' }))).toBe(false);
    expect(isTypingKey(key({ tagName: 'DIV', isContentEditable: false }))).toBe(false);
    expect(isTypingKey(key(null))).toBe(false);
  });
});
