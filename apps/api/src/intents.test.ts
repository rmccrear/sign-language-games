import { describe, expect, it } from "bun:test";
import {
  ADVENTURE_CATEGORIES,
  CONVERSATION_CATEGORIES,
  categoryGuide,
  checkIntentDiversity as checkDiversity,
} from "./intents";

const checkIntentDiversity = (choices: Parameters<typeof checkDiversity>[0]) =>
  checkDiversity(choices, CONVERSATION_CATEGORIES);

describe("adventure categories", () => {
  const choices = [
    { id: "A", category: "talk" },
    { id: "B", category: "investigate" },
    { id: "C", category: "use-item" },
    { id: "D", category: "be-bold" },
  ];

  it("are accepted for adventures and rejected for conversations", () => {
    expect(checkDiversity(choices, ADVENTURE_CATEGORIES)).toEqual({ ok: true });
    expect(checkDiversity(choices, CONVERSATION_CATEGORIES).ok).toBe(false);
  });

  it("does not accept names inherited from Object", () => {
    const result = checkDiversity([{ id: "A", category: "constructor" }], ADVENTURE_CATEGORIES);
    expect(result.ok).toBe(false);
  });
});

describe("checkIntentDiversity", () => {
  it("passes when all four choices have distinct valid categories", () => {
    const result = checkIntentDiversity([
      { id: "A", category: "greet", text: "Hello!" },
      { id: "B", category: "request-item", text: "Could I order a coffee, please?" },
      { id: "C", category: "ask-information", text: "Which way is north from here?" },
      { id: "D", category: "decline-or-leave", text: "No thank you, goodbye." },
    ]);
    expect(result).toEqual({ ok: true });
  });

  it("normalizes category casing and surrounding whitespace", () => {
    const result = checkIntentDiversity([
      { id: "A", category: " Greet ", text: "Hello!" },
      { id: "B", category: "REQUEST-ITEM", text: "Could I order a coffee?" },
      { id: "C", category: "ask-information", text: "Which way is north?" },
      { id: "D", category: "make-plan", text: "Let's meet at ten." },
    ]);
    expect(result).toEqual({ ok: true });
  });

  it("fails when two choices share a category, naming ids and category", () => {
    const result = checkIntentDiversity([
      { id: "A", category: "request-item", text: "order a coffee" },
      { id: "B", category: "greet", text: "hello" },
      { id: "C", category: "request-item", text: "order a water" },
      { id: "D", category: "decline-or-leave", text: "goodbye" },
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toContain("A and C are both request-item");
      expect(result.errors.length).toBe(1);
    }
  });

  it("fails when a category is missing", () => {
    const result = checkIntentDiversity([
      { id: "A", text: "hello" },
      { id: "B", category: "request-item", text: "Could I order a coffee?" },
      { id: "C", category: "ask-information", text: "Which way is north?" },
      { id: "D", category: "make-plan", text: "Let's meet at ten." },
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.length).toBe(1);
      expect(result.errors[0]).toContain("choice A");
      expect(result.errors[0]).toContain("missing a category");
    }
  });

  it("fails when a category is not a known category", () => {
    const result = checkIntentDiversity([
      { id: "A", category: "get-drink", text: "order a coffee" },
      { id: "B", category: "greet", text: "hello" },
      { id: "C", category: "ask-information", text: "Which way is north?" },
      { id: "D", category: "make-plan", text: "Let's meet at ten." },
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.length).toBe(1);
      expect(result.errors[0]).toContain("choice A");
      expect(result.errors[0]).toContain('invalid category "get-drink"');
    }
  });

  it("reports missing, invalid and duplicate problems together", () => {
    const result = checkIntentDiversity([
      { id: "A", category: "greet", text: "hello" },
      { id: "B", text: "no category here" },
      { id: "C", category: "greet", text: "hi again" },
      { id: "D", category: "nonsense", text: "huh" },
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.length).toBe(3);
      expect(result.errors.some((error) => error.includes("A and C are both greet"))).toBe(true);
      expect(result.errors.some((error) => error.includes("choice B is missing a category"))).toBe(true);
      expect(result.errors.some((error) => error.includes("choice D has invalid category"))).toBe(true);
    }
  });

  it("falls back to a positional label when an id is empty", () => {
    const result = checkIntentDiversity([{ id: "  ", category: "nope", text: "x" }]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors[0]).toContain("choice #1");
    }
  });
});

describe("categoryGuide", () => {
  for (const categories of [CONVERSATION_CATEGORIES, ADVENTURE_CATEGORIES]) {
    it(`lists every category once with a meaning and an example (${Object.keys(categories)[0]}...)`, () => {
      const lines = categoryGuide(categories).split("\n");
      const names = Object.keys(categories);
      expect(names.length).toBe(8);
      expect(lines.length).toBe(names.length);
      names.forEach((name, index) => {
        expect(lines[index]).toStartWith(`- ${name}: `);
        expect(lines[index]).toContain("Example:");
      });
    });
  }
});
