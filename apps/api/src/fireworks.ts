import {
  CHOICE_IDS,
  INTRO_SCENE_ID,
  SIGN_LETTERS,
  getGenre,
  validateScene,
  type GenreId,
  type StoryChoice,
  type StoryChoiceId,
  type StoryScene,
} from "@sign-language-games/shared";
import type { Bindings } from "./bindings";
import { GENRE_BRIEFS } from "./genre-briefs";
import { categoryGuide, checkIntentDiversity, type CategorySet } from "./intents";

export type SceneResult =
  | { ok: true; scene: StoryScene }
  | { ok: false; status: 422 | 502; errors: string[] };

type ChatMessage = { role: "system" | "user"; content: string };

type CategorizedChoice = StoryChoice & { category: string };
type CategorizedScene = { id: string; prompt: string; choices: CategorizedChoice[] };

const MAX_ATTEMPTS = 3;

const SIGN_LETTERS_TEXT = SIGN_LETTERS.join(" ");

const CONVERSATION_WORDS =
  `FOOD for "I'm hungry", LOST for asking directions, CAB for transport, BYE for leaving, SODA for ordering a drink`;
const ADVENTURE_WORDS =
  "FEED for sharing your lunch with a dragon, FEET for following footprints, SEAL for shutting a hatch, FLEE for running away, TOOL for grabbing a spanner";

const ADVENTURE_RULES = `- Write for all ages in simple, everyday English. Nothing gory, cruel or truly frightening, and no weapons or killing.
- The prompt must set up one clear, surprising moment and end by asking the learner what they do.
- Each choice must be something the learner could do right now in that moment, and should lead somewhere different.`;

const CONVERSATION_EXAMPLE = `{
  "id": "intro",
  "prompt": "You step into the busy station cafe. The barista looks at you expectantly. What do you say?",
  "choices": [
    {
      "id": "A",
      "intent": "express a need",
      "category": "request-item",
      "text": "I'm hungry - could I order a warm sandwich and a coffee, please?",
      "nextSceneId": "ordering-food",
      "word": "FOOD"
    },
    {
      "id": "B",
      "intent": "ask direction",
      "category": "ask-information",
      "text": "Excuse me, which way is north from here?",
      "nextSceneId": "asking-directions",
      "word": "LOST"
    },
    {
      "id": "C",
      "intent": "greet the barista",
      "category": "greet",
      "text": "Hello! Good afternoon, it is nice to meet you.",
      "nextSceneId": "greeting-the-barista",
      "word": "GOOD"
    },
    {
      "id": "D",
      "intent": "exit politely",
      "category": "decline-or-leave",
      "text": "No thank you, I have to head off now - goodbye.",
      "nextSceneId": "leaving-politely",
      "word": "BYE"
    }
  ]
}`;

/** Set outside every genre on purpose, so the model copies its shape and not its story. */
const ADVENTURE_EXAMPLE = `{
  "id": "parrot-island",
  "prompt": "Your boat bumps onto a sandy island. A parrot in a tiny pirate hat blocks the path to a glowing cave. What do you do?",
  "choices": [
    {
      "id": "A",
      "intent": "search the sand",
      "category": "use-item",
      "text": "Grab the rusty spade and dig under the palm tree.",
      "nextSceneId": "buried-box",
      "word": "DIG"
    },
    {
      "id": "B",
      "intent": "get away",
      "category": "hide-or-escape",
      "text": "Hop back into your boat and row around the island.",
      "nextSceneId": "around-the-island",
      "word": "BOAT"
    },
    {
      "id": "C",
      "intent": "chat with the parrot",
      "category": "talk",
      "text": "Call out to the parrot and ask about its hat.",
      "nextSceneId": "parrot-chat",
      "word": "CALL"
    },
    {
      "id": "D",
      "intent": "be brave",
      "category": "be-bold",
      "text": "Go straight past the parrot and into the cave.",
      "nextSceneId": "glowing-cave",
      "word": "GO"
    }
  ]
}`;

export function systemPrompt(genre: GenreId): string {
  const brief = GENRE_BRIEFS[genre];
  const adventure = genre !== "everyday";
  const categoryNames = Object.keys(brief.categories);
  const categoryList = categoryNames.join(", ");
  const categoryEnum = categoryNames.map((name) => `"${name}"`).join(", ");

  return `You generate stories for a sign-language learning game.
Respond with ONE JSON object and nothing else (no markdown, no code fences, no commentary).
The object must be a StoryScene with exactly these fields.

JSON Schema:
{
  "type": "object",
  "additionalProperties": false,
  "required": ["id", "prompt", "choices"],
  "properties": {
    "id": {
      "type": "string",
      "description": "lowercase kebab-case scene identifier, e.g. 'intro'"
    },
    "prompt": {
      "type": "string",
      "description": "one to three sentences describing the situation"
    },
    "choices": {
      "type": "array",
      "minItems": 4,
      "maxItems": 4,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["id", "intent", "category", "text", "nextSceneId", "word"],
        "properties": {
          "id": { "type": "string", "enum": ["A", "B", "C", "D"] },
          "intent": {
            "type": "string",
            "description": "short intent label, distinct across the four choices"
          },
          "category": {
            "type": "string",
            "enum": [${categoryEnum}],
            "description": "the intent category this choice performs; all four choices MUST use different categories"
          },
          "text": {
            "type": "string",
            "description": "${adventure ? "what the learner does, as a short instruction such as 'Follow the trail of glitter.'" : "what the learner says or signs"}"
          },
          "nextSceneId": {
            "type": "string",
            "description": "id of the following scene; use 'intro' to loop back"
          },
          "word": {
            "type": "string",
            "description": "one UPPER-CASE English word, 2-6 letters, that the learner fingerspells to pick this choice; it must use ONLY these letters: ${SIGN_LETTERS_TEXT}"
          }
        }
      }
    }
  }
}

Rules:
- The top-level object IS the scene. Do not wrap it in { "scene": ... }.
- "choices" must contain exactly 4 items, with ids "A", "B", "C", "D" in that order.
- Every choice must have a non-empty "intent", and all four intents must be distinct.
- Every choice must have a "category" chosen from exactly these values: ${categoryList}.
- All four categories MUST be different: no two choices may share a category.
- The choice "text" must clearly perform that category's action (a "${adventure ? "use-item" : "request-item"}" choice must actually ${adventure ? "use" : "ask for"} an item, not merely mention one).
- Every choice must have non-empty "text".
- Every choice must include "nextSceneId"; if unsure, use "intro".
- Every choice must have a "word": one UPPER-CASE English word, 2-6 letters long, using ONLY these letters: ${SIGN_LETTERS_TEXT}.
- Each "word" must relate to that choice's meaning (examples from the game: ${adventure ? ADVENTURE_WORDS : CONVERSATION_WORDS}).
- The four words must start with four DIFFERENT letters, so the first sign already decides which choice is being spelled.
- Before answering, check every letter of every word against the allowed letter list: ${SIGN_LETTERS_TEXT}. A word containing any other letter is invalid.
${adventure ? ADVENTURE_RULES : "- Only use vocabulary appropriate for a learner who knows the provided signs."}

Intent categories (pick four different ones, one per choice):
${categoryGuide(brief.categories)}

Example response (complete, valid StoryScene${adventure ? "; copy its shape, not its story" : ""}):
${adventure ? ADVENTURE_EXAMPLE : CONVERSATION_EXAMPLE}`;
}

export function userPrompt(genre: GenreId): string {
  const brief = GENRE_BRIEFS[genre];
  const context =
    genre === "everyday"
      ? [`Known signs the learner can use: ${brief.knownSigns.join(", ")}`]
      : [
          `Genre: ${getGenre(genre).title}`,
          `Tone: ${brief.tone}`,
        ];
  return [
    `Setting: ${brief.setting}`,
    `Goal: ${brief.goal}`,
    ...context,
    "Generate one StoryScene as JSON with four choices A-D that use four different intent categories.",
  ].join("\n");
}

function correctionPrompt(errors: string[], categories: CategorySet): string {
  return [
    "Your previous JSON did not satisfy the required StoryScene rules (schema and intent diversity).",
    "Validation errors:",
    ...errors.map((error) => `- ${error}`),
    "Return the corrected StoryScene as a single JSON object with the required fields",
    "id, prompt, and choices[] where each choice has id (A|B|C|D), intent, category, text, nextSceneId, word.",
    `Every choice needs a "category" from: ${Object.keys(categories).join(", ")}.`,
    "All four categories MUST be different, and each choice's text must clearly perform its category's action.",
    `Every choice also needs a "word": one UPPER-CASE English word, 2-6 letters, using ONLY these letters: ${SIGN_LETTERS_TEXT}.`,
    "The four words must start with four DIFFERENT letters and relate to their choice's meaning.",
    "No markdown, no code fences, no extra keys.",
  ].join("\n");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function isChoiceId(value: string): value is StoryChoiceId {
  return (CHOICE_IDS as readonly string[]).includes(value);
}

function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return slug.length > 0 ? slug : "scene";
}

/**
 * Coerces a loosely-shaped model response into a StoryScene: unwraps a
 * { scene: {...} } wrapper, fills a missing scene id with a slug, assigns
 * choice ids A-D by position when missing/invalid/duplicated, keeps each
 * choice's lowercased intent category, uppercases/cleans each choice's
 * spelling word (dropping it when empty), and defaults a missing nextSceneId
 * to the intro scene.
 */
function normalizeScene(raw: unknown): CategorizedScene {
  const root: Record<string, unknown> = isRecord(raw) ? raw : {};
  const candidate: Record<string, unknown> = isRecord(root.scene) ? root.scene : root;

  const prompt = (asString(candidate.prompt) ?? asString(candidate.text) ?? "").trim();
  const rawSceneId = (asString(candidate.id) ?? asString(candidate.sceneId) ?? "").trim();
  const id = rawSceneId.length > 0 ? rawSceneId : slugify(prompt);

  const rawChoices: unknown[] = Array.isArray(candidate.choices)
    ? candidate.choices
    : Array.isArray(candidate.options)
      ? candidate.options
      : [];

  const used = new Set<StoryChoiceId>();

  const choices: CategorizedChoice[] = rawChoices.slice(0, CHOICE_COUNT).map((entry, index) => {
    const choice: Record<string, unknown> = isRecord(entry)
      ? entry
      : typeof entry === "string"
        ? { text: entry }
        : {};

    const rawChoiceId = (asString(choice.id) ?? asString(choice.choiceId) ?? asString(choice.label) ?? "")
      .trim()
      .toUpperCase();

    const positional: StoryChoiceId = CHOICE_IDS[index] ?? "A";
    const nextFree: StoryChoiceId = CHOICE_IDS.find((cid) => !used.has(cid)) ?? positional;
    const choiceId: StoryChoiceId = isChoiceId(rawChoiceId) && !used.has(rawChoiceId) ? rawChoiceId : nextFree;
    used.add(choiceId);

    const rawNext = (asString(choice.nextSceneId) ?? asString(choice.next_scene_id) ?? asString(choice.next) ?? "").trim();
    const category = (asString(choice.category) ?? "").trim().toLowerCase();
    const word = (asString(choice.word) ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z]/g, "");

    return {
      id: choiceId,
      intent: (asString(choice.intent) ?? "").trim(),
      category,
      text: (asString(choice.text) ?? asString(choice.say) ?? "").trim(),
      nextSceneId: rawNext.length > 0 ? rawNext : INTRO_SCENE_ID,
      ...(word.length > 0 ? { word } : {}),
    };
  });

  return { id, prompt, choices };
}

const CHOICE_COUNT = CHOICE_IDS.length;

/**
 * Last-resort recovery for the Phase 3 spelling words: when a scene fails
 * validation ONLY because of its "word" fields (missing word, bad length,
 * letters the game cannot sign, or two words starting with the same letter),
 * the scene is still usable in single-letter mode. Returns a copy of the scene
 * with every choice's `word` removed, but only when
 *   (a) the error list is non-empty and EVERY error message mentions "word", and
 *   (b) the word-less scene then passes validateScene.
 * Returns null otherwise (mixed errors, no errors at all, or a scene that is
 * still invalid once the words are gone), meaning the attempt really failed.
 */
export function dropWordsIfOnlyWordErrors(scene: StoryScene, errors: string[]): StoryScene | null {
  if (errors.length === 0) return null;
  if (!errors.every((error) => error.toLowerCase().includes("word"))) return null;

  const choices = Array.isArray(scene.choices) ? scene.choices : [];
  const wordless: StoryScene = {
    ...scene,
    choices: choices.map((choice) => {
      const copy: StoryChoice = { ...choice };
      delete copy.word;
      return copy;
    }),
  };

  return validateScene(wordless).ok ? wordless : null;
}

async function callFireworks(
  env: Bindings,
  messages: ChatMessage[],
): Promise<{ ok: true; content: string } | { ok: false; status: 422 | 502; errors: string[] }> {
  let response: Response;
  try {
    response = await fetch(`${env.FIREWORKS_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.FIREWORKS_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.FIREWORKS_MODEL,
        response_format: { type: "json_object" },
        max_tokens: 4000,
        messages,
      }),
    });
  } catch {
    return { ok: false, status: 502, errors: ["Failed to reach Fireworks API"] };
  }

  if (!response.ok) {
    return {
      ok: false,
      status: 502,
      errors: [`Fireworks API returned ${response.status}`],
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    return { ok: false, status: 502, errors: ["Fireworks API returned invalid JSON"] };
  }

  const content = extractContent(payload);
  if (content === undefined) {
    return {
      ok: false,
      status: 502,
      errors: ["Fireworks API response missing message content"],
    };
  }

  return { ok: true, content };
}

export async function generateStoryScene(
  env: Bindings,
  genre: GenreId,
): Promise<SceneResult> {
  const { categories } = GENRE_BRIEFS[genre];
  const baseMessages: ChatMessage[] = [
    { role: "system", content: systemPrompt(genre) },
    { role: "user", content: userPrompt(genre) },
  ];

  let lastFailure: { status: 422 | 502; errors: string[] } | undefined;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const isFinalAttempt = attempt === MAX_ATTEMPTS - 1;
    const messages: ChatMessage[] =
      attempt === 0
        ? baseMessages
        : [...baseMessages, { role: "user", content: correctionPrompt(lastFailure?.errors ?? [], categories) }];

    const call = await callFireworks(env, messages);
    if (!call.ok) {
      return call;
    }

    let candidate: unknown;
    try {
      candidate = JSON.parse(call.content);
    } catch {
      lastFailure = { status: 502, errors: ["Fireworks API content was not valid JSON"] };
      continue;
    }

    if (!isRecord(candidate)) {
      lastFailure = { status: 422, errors: ["Fireworks API content was not a JSON object"] };
      continue;
    }

    const scene = normalizeScene(candidate);
    const result = validateScene(scene);
    if (!result.ok) {
      // Spelling words are the only recoverable failure: on the last attempt,
      // fall back to the same scene without words (single-letter mode still works).
      if (isFinalAttempt) {
        const wordless = dropWordsIfOnlyWordErrors(scene, result.errors);
        if (wordless) {
          const wordlessDiversity = checkIntentDiversity(wordless.choices, categories);
          if (wordlessDiversity.ok) {
            return { ok: true, scene: wordless };
          }
        }
      }
      lastFailure = { status: 422, errors: result.errors };
      continue;
    }

    const diversity = checkIntentDiversity(scene.choices, categories);
    if (!diversity.ok) {
      lastFailure = { status: 422, errors: diversity.errors };
      continue;
    }

    return { ok: true, scene };
  }

  return {
    ok: false,
    status: lastFailure?.status ?? 422,
    errors: lastFailure?.errors ?? ["Failed to generate a valid scene"],
  };
}

function extractContent(payload: unknown): string | undefined {
  if (typeof payload !== "object" || payload === null) return undefined;
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return undefined;
  const message = (choices[0] as { message?: unknown }).message;
  if (typeof message !== "object" || message === null) return undefined;
  const content = (message as { content?: unknown }).content;
  return typeof content === "string" ? content : undefined;
}
