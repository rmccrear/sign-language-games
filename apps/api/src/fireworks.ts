import {
  CHOICE_IDS,
  INTRO_SCENE_ID,
  LETTER_PACKS,
  MAX_SEEN_OPTIONS,
  SIGN_LETTERS,
  findRepeats,
  getGenre,
  validateScene,
  type GenreId,
  type SignLetter,
  type StoryChoice,
  type StoryChoiceId,
  type StoryScene,
  type StorySoFar,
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
/** One model call may not hold a request open longer than this. */
const UPSTREAM_TIMEOUT_MS = 25_000;
/**
 * Caps on model output. The request carries player-supplied text into the
 * prompt, so a reply is never trusted to be short.
 */
const MAX_PROMPT_CHARS = 600;
const MAX_CHOICE_TEXT_CHARS = 240;
const MAX_LABEL_CHARS = 60;

/**
 * Web builds from before packs 4-7 send no letters and know only these 13.
 */
export const DEFAULT_STORY_LETTERS: readonly SignLetter[] = LETTER_PACKS.slice(0, 3).flat();

type SampleWord = { word: string; use: string };

const CONVERSATION_WORDS: readonly SampleWord[] = [
  { word: "FOOD", use: `for "I'm hungry"` },
  { word: "LOST", use: "for asking directions" },
  { word: "CAB", use: "for transport" },
  { word: "BYE", use: "for leaving" },
  { word: "SODA", use: "for ordering a drink" },
];
const ADVENTURE_WORDS: readonly SampleWord[] = [
  { word: "FEED", use: "for sharing your lunch with a dragon" },
  { word: "FEET", use: "for following footprints" },
  { word: "SEAL", use: "for shutting a hatch" },
  { word: "FLEE", use: "for running away" },
  { word: "TOOL", use: "for grabbing a spanner" },
];

/** The sample words that can be spelled with the allowed letters, formatted for the prompt. */
function sampleWords(samples: readonly SampleWord[], letters: readonly SignLetter[]): string {
  const allowed = new Set<string>(letters);
  return samples
    .filter(({ word }) => [...word].every((letter) => allowed.has(letter)))
    .map(({ word, use }) => `${word} ${use}`)
    .join(", ");
}

/** True when two letter lists are identical, order included. */
function sameLetters(a: readonly SignLetter[], b: readonly SignLetter[]): boolean {
  return a.length === b.length && a.every((letter, index) => letter === b[index]);
}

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
      "text": "I'm hungry - could I have an apple and a coffee, please?",
      "cue": "apple",
      "nextSceneId": "ordering-food",
      "word": "FOOD"
    },
    {
      "id": "B",
      "intent": "ask direction",
      "category": "ask-information",
      "text": "Excuse me, which way is the bus stop?",
      "cue": "bus",
      "nextSceneId": "asking-directions",
      "word": "LOST"
    },
    {
      "id": "C",
      "intent": "greet the barista",
      "category": "greet",
      "text": "Good afternoon! What a cosy cafe this is.",
      "cue": "cafe",
      "nextSceneId": "greeting-the-barista",
      "word": "GOOD"
    },
    {
      "id": "D",
      "intent": "exit politely",
      "category": "decline-or-leave",
      "text": "No thank you, I have to dash - goodbye.",
      "cue": "dash",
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
      "intent": "chat with the parrot",
      "category": "talk",
      "text": "Ask the parrot about its tiny hat.",
      "cue": "ask",
      "nextSceneId": "parrot-chat",
      "word": "TALE"
    },
    {
      "id": "B",
      "intent": "get away",
      "category": "hide-or-escape",
      "text": "Hop back into your boat and row around the island.",
      "cue": "boat",
      "nextSceneId": "around-the-island",
      "word": "SAIL"
    },
    {
      "id": "C",
      "intent": "be brave",
      "category": "be-bold",
      "text": "Go straight past the parrot and into the cave.",
      "cue": "cave",
      "nextSceneId": "glowing-cave",
      "word": "GO"
    },
    {
      "id": "D",
      "intent": "search the sand",
      "category": "use-item",
      "text": "Dig under the palm tree with a rusty spade.",
      "cue": "dig",
      "nextSceneId": "buried-box",
      "word": "DIG"
    }
  ]
}`;

export function systemPrompt(
  genre: GenreId,
  letters: readonly SignLetter[] = DEFAULT_STORY_LETTERS,
): string {
  const brief = GENRE_BRIEFS[genre];
  const adventure = genre !== "everyday";
  const categoryNames = Object.keys(brief.categories);
  const categoryList = categoryNames.join(", ");
  const categoryEnum = categoryNames.map((name) => `"${name}"`).join(", ");
  const lettersText = letters.join(" ");
  const exampleNote = sameLetters(letters, DEFAULT_STORY_LETTERS)
    ? ""
    : "The example's words may use letters outside this list; yours must not.\n\n";
  const wordExamples = adventure
    ? sampleWords(ADVENTURE_WORDS, letters)
    : sampleWords(CONVERSATION_WORDS, letters);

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
      "description": "one or two short sentences describing the situation"
    },
    "choices": {
      "type": "array",
      "minItems": 4,
      "maxItems": 4,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["id", "intent", "category", "text", "cue", "nextSceneId", "word"],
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
          "cue": {
            "type": "string",
            "description": "one memorable word copied from this choice's text that starts with this choice's id letter"
          },
          "nextSceneId": {
            "type": "string",
            "description": "id of the following scene; use 'intro' to loop back"
          },
          "word": {
            "type": "string",
            "description": "one UPPER-CASE English word, 2-6 letters, that the learner fingerspells to pick this choice; it must use ONLY these letters: ${lettersText}"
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
- Keep the story moving. The prompt must bring a new event, discovery, place or character, and every choice must lead to a real change in the plot, not more of the same moment.
- Every choice must have a "cue": one memorable word that starts with the choice's OWN id letter (choice A: a word starting with A, B with B, C with C, D with D) and appears in that choice's "text", spelled exactly the same. Write it in lower case, and keep normal capitals in "text" ("I would like an apple", never "an Apple"). It teaches the letter, like "B for Boo".
- Pick each cue first, then write a natural sentence around it. Use a vivid noun or verb of 3 or more letters (Ask, Apple, Boat, Bell, Cave, Climb, Dig, Door), never a filler word such as "and", "but", "could" or "do".
- A "cue" may use any letters of the alphabet. It is separate from "word", and the two may differ.
- Every choice must include "nextSceneId"; if unsure, use "intro".
- Every choice must have a "word": one UPPER-CASE English word, 2-6 letters long, using ONLY these letters: ${lettersText}.
- Each "word" must relate to that choice's meaning${wordExamples ? ` (examples from the game: ${wordExamples})` : ""}.
- The four words must start with four DIFFERENT letters, so the first sign already decides which choice is being spelled.
- Before answering, check every letter of every word against the allowed letter list: ${lettersText}. A word containing any other letter is invalid.
${adventure ? ADVENTURE_RULES : "- Only use vocabulary appropriate for a learner who knows the provided signs."}

Intent categories (pick four different ones, one per choice):
${categoryGuide(brief.categories)}

${exampleNote}Example response (complete, valid StoryScene${adventure ? "; copy its shape, not its story" : ""}):
${adventure ? ADVENTURE_EXAMPLE : CONVERSATION_EXAMPLE}`;
}

const clip = (value: unknown, max: number): string =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

function normalizeLetters(raw: unknown): SignLetter[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const given = new Set(raw.filter((value): value is string => typeof value === "string"));
  const letters = SIGN_LETTERS.filter((letter) => given.has(letter));
  return letters.length >= 8 ? letters : undefined;
}

/** Reads the client's story so far, capping its size and ignoring anything malformed. */
export function parseStorySoFar(body: unknown): StorySoFar {
  const { previous, seen, letters } = isRecord(body) ? body : {};
  const prompt = isRecord(previous) ? clip(previous.prompt, 600) : "";
  const choice = isRecord(previous) ? clip(previous.choice, 200) : "";
  const options = (Array.isArray(seen) ? seen.slice(-MAX_SEEN_OPTIONS) : [])
    .filter(isRecord)
    .map((option) => ({ text: clip(option.text, 200), word: clip(option.word, 6) }))
    .filter((option) => option.text.length > 0);
  const allowedLetters = normalizeLetters(letters);
  return {
    ...(prompt && choice ? { previous: { prompt, choice } } : {}),
    seen: options,
    ...(allowedLetters ? { letters: allowedLetters } : {}),
  };
}

export function userPrompt(genre: GenreId, soFar: StorySoFar = { seen: [] }): string {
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
    ...(soFar.previous
      ? [
          `The learner just played this scene: ${JSON.stringify(soFar.previous.prompt)}`,
          `They chose: ${JSON.stringify(soFar.previous.choice)}`,
          "Continue the story. In a few words, show the result of that choice; then jump straight to the next big plot event, one step closer to the goal. Do not linger in the same moment or ask about the same problem again.",
        ]
      : []),
    ...(soFar.seen.length > 0
      ? [
          "These options were already offered. Do not repeat or reword any of them, and do not reuse their words:",
          ...soFar.seen.map(({ text, word }) => `- ${JSON.stringify(text)}${word ? ` (${word})` : ""}`),
        ]
      : []),
    "Generate one StoryScene as JSON with four choices A-D that use four different intent categories.",
  ].join("\n");
}

function correctionPrompt(
  errors: string[],
  categories: CategorySet,
  letters: readonly SignLetter[] = DEFAULT_STORY_LETTERS,
): string {
  const lettersText = letters.join(" ");
  return [
    "Your previous JSON did not satisfy the required StoryScene rules (schema and intent diversity).",
    "Validation errors:",
    ...errors.map((error) => `- ${error}`),
    "Return the corrected StoryScene as a single JSON object with the required fields",
    "id, prompt, and choices[] where each choice has id (A|B|C|D), intent, category, text, cue, nextSceneId, word.",
    `Every choice needs a "category" from: ${Object.keys(categories).join(", ")}.`,
    "All four categories MUST be different, and each choice's text must clearly perform its category's action.",
    `Every choice also needs a "word": one UPPER-CASE English word, 2-6 letters, using ONLY these letters: ${lettersText}.`,
    `Every choice also needs a "cue": a word of 3 or more letters that starts with the choice's own id letter and appears in its text.`,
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
 * spelling word and cue (dropping them when empty), and defaults a missing nextSceneId
 * to the intro scene.
 */
function normalizeScene(raw: unknown): CategorizedScene {
  const root: Record<string, unknown> = isRecord(raw) ? raw : {};
  const candidate: Record<string, unknown> = isRecord(root.scene) ? root.scene : root;

  const prompt = (asString(candidate.prompt) ?? asString(candidate.text) ?? "").trim().slice(0, MAX_PROMPT_CHARS);
  const rawSceneId = (asString(candidate.id) ?? asString(candidate.sceneId) ?? "").trim().slice(0, MAX_LABEL_CHARS);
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

    const rawNext = (asString(choice.nextSceneId) ?? asString(choice.next_scene_id) ?? asString(choice.next) ?? "")
      .trim()
      .slice(0, MAX_LABEL_CHARS);
    const category = (asString(choice.category) ?? "").trim().toLowerCase().slice(0, MAX_LABEL_CHARS);
    const word = (asString(choice.word) ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z]/g, "");
    const cue = (asString(choice.cue) ?? "").trim().slice(0, MAX_LABEL_CHARS);

    return {
      id: choiceId,
      intent: (asString(choice.intent) ?? "").trim().slice(0, MAX_LABEL_CHARS),
      category,
      text: (asString(choice.text) ?? asString(choice.say) ?? "").trim().slice(0, MAX_CHOICE_TEXT_CHARS),
      nextSceneId: rawNext.length > 0 ? rawNext : INTRO_SCENE_ID,
      ...(word.length > 0 ? { word } : {}),
      ...(cue.length > 0 ? { cue } : {}),
    };
  });

  return { id, prompt, choices };
}

const CHOICE_COUNT = CHOICE_IDS.length;

/**
 * Last-resort recovery when a scene fails validation ONLY because of its
 * optional learning aids: the spelling words and the letter cues. The scene is
 * still playable without them, so this returns a copy with whichever of the two
 * the errors complain about removed from every choice. Returns null when there
 * is nothing to recover (no errors, or errors about anything else) or when the
 * stripped scene is still invalid.
 */
export function dropBrokenAids(
  scene: StoryScene,
  errors: string[],
  letters: readonly SignLetter[] = SIGN_LETTERS,
): StoryScene | null {
  const aboutWord = (error: string) => /\bwords?\b/.test(error);
  const aboutCue = (error: string) => /\bcue\b/.test(error);
  if (errors.length === 0) return null;
  if (!errors.every((error) => aboutWord(error) || aboutCue(error))) return null;

  const dropWords = errors.some(aboutWord);
  const dropCues = errors.some(aboutCue);
  const stripped: StoryScene = {
    ...scene,
    choices: scene.choices.map((choice) => {
      const copy: StoryChoice = { ...choice };
      if (dropWords) delete copy.word;
      if (dropCues) delete copy.cue;
      return copy;
    }),
  };

  return validateScene(stripped, letters).ok ? stripped : null;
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
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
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
  soFar: StorySoFar = { seen: [] },
): Promise<SceneResult> {
  const { categories } = GENRE_BRIEFS[genre];
  const allowedLetters = soFar.letters ?? DEFAULT_STORY_LETTERS;
  const baseMessages: ChatMessage[] = [
    { role: "system", content: systemPrompt(genre, allowedLetters) },
    { role: "user", content: userPrompt(genre, soFar) },
  ];

  let lastFailure: { status: 422 | 502; errors: string[] } | undefined;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const isFinalAttempt = attempt === MAX_ATTEMPTS - 1;
    const messages: ChatMessage[] =
      attempt === 0
        ? baseMessages
        : [...baseMessages, { role: "user", content: correctionPrompt(lastFailure?.errors ?? [], categories, allowedLetters) }];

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
    const repeats = findRepeats(scene, soFar.seen);
    const result = validateScene(scene, allowedLetters);
    if (!result.ok) {
      // Words and cues are the only recoverable failures: on the last attempt,
      // fall back to the same scene without them.
      if (isFinalAttempt) {
        const stripped = dropBrokenAids(scene, result.errors, allowedLetters);
        if (stripped && repeats.options.length === 0 && checkIntentDiversity(scene.choices, categories).ok) {
          return { ok: true, scene: stripped };
        }
      }
      lastFailure = { status: 422, errors: [...result.errors, ...repeats.options, ...repeats.spellings] };
      continue;
    }

    const diversity = checkIntentDiversity(scene.choices, categories);
    if (!diversity.ok) {
      lastFailure = { status: 422, errors: diversity.errors };
      continue;
    }

    // A repeated option is never acceptable. A repeated spelling word is worth
    // another try, but not worth failing the scene over.
    if (repeats.options.length > 0 || (!isFinalAttempt && repeats.spellings.length > 0)) {
      lastFailure = { status: 422, errors: [...repeats.options, ...repeats.spellings] };
      continue;
    }

    // validateScene allows a scene with no cues at all; ask again while we can.
    if (!isFinalAttempt && !scene.choices.some((choice) => choice.cue)) {
      lastFailure = { status: 422, errors: ['every choice is missing a "cue"'] };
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
