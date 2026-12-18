import { afterEach, describe, expect, test } from "bun:test";
import { GENRES, validateScene, type StoryScene } from "@sign-language-games/shared";
import app from "./index";
import { generateStoryScene, systemPrompt, userPrompt } from "./fireworks";
import { GENRE_BRIEFS } from "./genre-briefs";
import { checkIntentDiversity } from "./intents";
import type { Bindings } from "./bindings";

const env = {
  FIREWORKS_BASE_URL: "https://fireworks.test",
  FIREWORKS_MODEL: "test",
  FIREWORKS_API_KEY: "test",
  STORY_LIMITER: { limit: async () => ({ success: true }) },
} as unknown as Bindings;

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** The example scene embedded at the end of a genre's system prompt. */
function exampleOf(prompt: string): StoryScene {
  return JSON.parse(prompt.slice(prompt.lastIndexOf("\n{\n") + 1)) as StoryScene;
}

/** Makes the model answer with `scene`; returns the request bodies it was sent. */
function stubModel(scene: StoryScene): string[] {
  const sent: string[] = [];
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    sent.push(String(init?.body));
    return Response.json({ choices: [{ message: { content: JSON.stringify(scene) } }] });
  }) as unknown as typeof fetch;
  return sent;
}

const post = (body: unknown) =>
  app.request(
    "/story/generate",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    env,
  );

describe("genre prompts", () => {
  for (const { id } of GENRES) {
    test(`${id}: the example follows the rules the model is given`, () => {
      const example = exampleOf(systemPrompt(id));
      expect(validateScene(example)).toEqual({ ok: true });
      expect(example.choices.every((choice) => !!choice.cue && !!choice.word)).toBe(true);
      expect(checkIntentDiversity(example.choices, GENRE_BRIEFS[id].categories)).toEqual({ ok: true });
      expect(userPrompt(id)).toContain(GENRE_BRIEFS[id].setting);
    });
  }
});

describe("generateStoryScene", () => {
  test("holds an adventure to the adventure categories", async () => {
    const sent = stubModel(exampleOf(systemPrompt("everyday")));
    const result = await generateStoryScene(env, "space");
    expect(result.ok).toBe(false);
    expect(sent.length).toBe(3);
    expect(sent[1]).toContain("hide-or-escape");
  });

  test("asks again for missing cues, then settles for a scene without them", async () => {
    const scene = exampleOf(systemPrompt("space"));
    for (const choice of scene.choices) delete choice.cue;
    const sent = stubModel(scene);
    const result = await generateStoryScene(env, "space");
    expect(result.ok).toBe(true);
    expect(sent.length).toBe(3);
    expect(sent[1]).toContain("missing a");
  });
});

describe("POST /story/generate", () => {
  test("generates in the requested genre", async () => {
    const sent = stubModel(exampleOf(systemPrompt("space")));
    const res = await post({ genre: "space" });
    expect(res.status).toBe(200);
    expect(sent[0]).toContain(GENRE_BRIEFS.space.setting);
  });

  test("treats a request without a genre as the cafe story", async () => {
    const sent = stubModel(exampleOf(systemPrompt("everyday")));
    const res = await post({ setting: "ignored place", goal: "x", knownSigns: [] });
    expect(res.status).toBe(200);
    expect(sent[0]).toContain(GENRE_BRIEFS.everyday.setting);
    expect(sent[0]).not.toContain("ignored place");
  });

  test("rejects an unknown genre without calling the model", async () => {
    const sent = stubModel(exampleOf(systemPrompt("space")));
    const res = await post({ genre: "western" });
    expect(res.status).toBe(400);
    expect(sent.length).toBe(0);
  });
});
