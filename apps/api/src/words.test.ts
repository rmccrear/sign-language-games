import { describe, expect, test } from "bun:test";
import { validateScene, type StoryScene } from "@sign-language-games/shared";
import {
  DEFAULT_STORY_LETTERS,
  dropBrokenAids,
  parseStorySoFar,
  systemPrompt,
} from "./fireworks";

/** A structurally valid scene whose four words are valid and start with F, L, G, B. */
function baseScene(): StoryScene {
  return {
    id: "intro",
    prompt: "You step into the busy station cafe. What do you say?",
    choices: [
      {
        id: "A",
        intent: "express a need",
        text: "I'm hungry - could I order a warm sandwich, please?",
        nextSceneId: "intro",
        word: "FOOD",
      },
      {
        id: "B",
        intent: "ask direction",
        text: "Excuse me, which way is north from here?",
        nextSceneId: "intro",
        word: "LOST",
      },
      {
        id: "C",
        intent: "greet the barista",
        text: "Hello! Good afternoon, it is nice to meet you.",
        nextSceneId: "intro",
        word: "GOOD",
      },
      {
        id: "D",
        intent: "exit politely",
        text: "No thank you, I have to head off now - goodbye.",
        nextSceneId: "intro",
        word: "BYE",
      },
    ],
  };
}

describe("dropBrokenAids", () => {
  test("returns the scene without words when every error is a word error", () => {
    const scene = baseScene();
    // FOOD and FLAG both start with F: the only validation error is word-related.
    scene.choices[1] = { ...scene.choices[1]!, word: "FLAG" };

    const validation = validateScene(scene);
    expect(validation.ok).toBe(false);
    const errors = validation.ok ? [] : validation.errors;
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.every((error) => error.toLowerCase().includes("word"))).toBe(true);

    const dropped = dropBrokenAids(scene, errors);
    if (dropped === null) {
      throw new Error("expected a word-less scene to be returned");
    }

    expect(dropped.id).toBe(scene.id);
    expect(dropped.prompt).toBe(scene.prompt);
    expect(dropped.choices.length).toBe(4);
    for (const choice of dropped.choices) {
      expect(choice.word).toBeUndefined();
      expect("word" in choice).toBe(false);
    }
    expect(validateScene(dropped).ok).toBe(true);
  });

  test("recovers when one choice is missing its word", () => {
    const scene = baseScene();
    scene.choices[2] = {
      id: "C",
      intent: "greet the barista",
      text: "Hello! Good afternoon, it is nice to meet you.",
      nextSceneId: "intro",
    };

    const validation = validateScene(scene);
    expect(validation.ok).toBe(false);
    const errors = validation.ok ? [] : validation.errors;
    expect(errors.every((error) => error.toLowerCase().includes("word"))).toBe(true);

    const dropped = dropBrokenAids(scene, errors);
    expect(dropped).not.toBeNull();
    expect(dropped?.choices.every((choice) => choice.word === undefined)).toBe(true);
  });

  test("returns null when word errors are mixed with other validation errors", () => {
    const scene = baseScene();
    scene.choices[1] = { ...scene.choices[1]!, word: "FLAG" }; // duplicate first letter F
    scene.choices[0] = { ...scene.choices[0]!, text: "" }; // non-word error

    const validation = validateScene(scene);
    expect(validation.ok).toBe(false);
    const errors = validation.ok ? [] : validation.errors;
    expect(errors.some((error) => error.toLowerCase().includes("word"))).toBe(true);
    expect(errors.some((error) => !error.toLowerCase().includes("word"))).toBe(true);

    expect(dropBrokenAids(scene, errors)).toBeNull();
  });

  test("returns null when there are no errors (documented: nothing to recover)", () => {
    const scene = baseScene();
    expect(validateScene(scene).ok).toBe(true);
    // With an empty error list the caller already has a valid scene, so the
    // helper signals "no fallback needed" by returning null.
    expect(dropBrokenAids(scene, [])).toBeNull();
  });

  test("returns null when the word-less scene still fails validation", () => {
    const scene = baseScene();
    scene.choices = scene.choices.slice(0, 3); // structurally broken: only three choices

    // Errors that mention only words, but dropping them cannot fix the structure.
    const dropped = dropBrokenAids(scene, [
      'scene "intro" choice #1 word "FOOD" must be 2-6 letters long',
    ]);
    expect(dropped).toBeNull();
  });

  test("drops broken cues but keeps good words", () => {
    const scene = baseScene();
    scene.choices = scene.choices.map((choice) => ({ ...choice, cue: "Zebra" }));
    const validation = validateScene(scene);
    const dropped = dropBrokenAids(scene, validation.ok ? [] : validation.errors);
    expect(dropped?.choices.every((choice) => !("cue" in choice))).toBe(true);
    expect(dropped?.choices.every((choice) => !!choice.word)).toBe(true);
  });
});

describe("parseStorySoFar letters", () => {
  test("keeps valid letters deduplicated in SIGN_LETTERS order", () => {
    const soFar = parseStorySoFar({
      seen: [],
      letters: ["Q", "E", "A", "E", "U", "B", "C", "D", "X", "Z", "?", 5, null],
    });
    expect(soFar.letters).toEqual(["A", "B", "C", "D", "E", "U", "X", "Q", "Z"]);
  });

  test("drops invalid entries and omits letters when fewer than 8 valid remain", () => {
    const tooFew = parseStorySoFar({
      seen: [],
      letters: ["A", "B", "C", "D", "O", "L", "I", "z", "!", 7],
    });
    expect("letters" in tooFew).toBe(false);
  });

  test("omits letters when the value is not an array", () => {
    const soFar = parseStorySoFar({ seen: [], letters: "A B C D O L I Y" });
    expect("letters" in soFar).toBe(false);
  });

  test("omits letters when missing", () => {
    const soFar = parseStorySoFar({ seen: [] });
    expect(soFar).toEqual({ seen: [] });
    expect("letters" in soFar).toBe(false);
  });
});

describe("systemPrompt letters", () => {
  test("lists the request's letters", () => {
    const letters = ["A", "B", "C", "D", "O", "L", "I", "U", "H", "W"] as const;
    const prompt = systemPrompt("everyday", letters);
    expect(prompt).toContain("A B C D O L I U H W");
    expect(prompt).not.toContain("A B C D O L I Y F G T S E");
  });

  test("leaves the sample words out when none can be spelled with packs 1-2", () => {
    const letters = ["A", "B", "C", "D", "O", "L", "I", "Y", "F", "G"] as const;
    expect(systemPrompt("space", letters)).not.toContain("examples from the game");
  });

  test("defaults to the 13 letters older web builds know", () => {
    const prompt = systemPrompt("everyday");
    expect(prompt).toContain(DEFAULT_STORY_LETTERS.join(" "));
  });
});
