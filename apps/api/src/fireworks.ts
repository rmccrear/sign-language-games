import {
  CHOICE_IDS,
  INTRO_SCENE_ID,
  validateScene,
  type StoryChoice,
  type StoryChoiceId,
  type StoryScene,
} from "@sign-language-games/shared";
import type { Bindings } from "./bindings";

export type StoryInput = {
  setting: string;
  goal: string;
  knownSigns: string[];
};

export type SceneResult =
  | { ok: true; scene: StoryScene }
  | { ok: false; status: 422 | 502; errors: string[] };

type ChatMessage = { role: "system" | "user"; content: string };

const SYSTEM_PROMPT = `You generate stories for a sign-language learning game.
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
        "required": ["id", "intent", "text", "nextSceneId"],
        "properties": {
          "id": { "type": "string", "enum": ["A", "B", "C", "D"] },
          "intent": {
            "type": "string",
            "description": "short intent label, distinct across the four choices"
          },
          "text": {
            "type": "string",
            "description": "what the learner says or signs"
          },
          "nextSceneId": {
            "type": "string",
            "description": "id of the following scene; use 'intro' to loop back"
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
- Every choice must have non-empty "text".
- Every choice must include "nextSceneId"; if unsure, use "intro".
- Only use vocabulary appropriate for a learner who knows the provided signs.

Example response (complete, valid StoryScene):
{
  "id": "intro",
  "prompt": "You step into the busy station cafe. The barista looks at you expectantly. What do you say?",
  "choices": [
    {
      "id": "A",
      "intent": "express a need",
      "text": "I'm hungry - could I order a warm sandwich and a coffee, please?",
      "nextSceneId": "ordering-food"
    },
    {
      "id": "B",
      "intent": "ask direction",
      "text": "Excuse me, which way is north from here?",
      "nextSceneId": "asking-directions"
    },
    {
      "id": "C",
      "intent": "transport",
      "text": "Where do I catch the bus to the city centre?",
      "nextSceneId": "taking-the-bus"
    },
    {
      "id": "D",
      "intent": "exit politely",
      "text": "Thank you, I have to head off now - goodbye.",
      "nextSceneId": "leaving-politely"
    }
  ]
}`;

function userPrompt(input: StoryInput): string {
  const signs = input.knownSigns.length > 0 ? input.knownSigns.join(", ") : "(none)";
  return [
    `Setting: ${input.setting}`,
    `Goal: ${input.goal}`,
    `Known signs the learner can use: ${signs}`,
    "Generate one StoryScene as JSON with four intent-distinct choices A-D.",
  ].join("\n");
}

function correctionPrompt(errors: string[]): string {
  return [
    "Your previous JSON did not match the required StoryScene schema.",
    "Validation errors:",
    ...errors.map((error) => `- ${error}`),
    "Return the corrected StoryScene as a single JSON object with the required fields",
    "id, prompt, and choices[] where each choice has id (A|B|C|D), intent, text, nextSceneId.",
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
 * choice ids A-D by position when missing/invalid/duplicated, and defaults a
 * missing nextSceneId to the intro scene.
 */
function normalizeScene(raw: unknown): StoryScene {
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

  const choices: StoryChoice[] = rawChoices.slice(0, CHOICE_COUNT).map((entry, index) => {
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

    return {
      id: choiceId,
      intent: (asString(choice.intent) ?? "").trim(),
      text: (asString(choice.text) ?? asString(choice.say) ?? "").trim(),
      nextSceneId: rawNext.length > 0 ? rawNext : INTRO_SCENE_ID,
    };
  });

  return { id, prompt, choices };
}

const CHOICE_COUNT = CHOICE_IDS.length;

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
  input: StoryInput,
): Promise<SceneResult> {
  const baseMessages: ChatMessage[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: userPrompt(input) },
  ];

  let lastFailure: { status: 422 | 502; errors: string[] } | undefined;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const messages: ChatMessage[] =
      attempt === 0
        ? baseMessages
        : [...baseMessages, { role: "user", content: correctionPrompt(lastFailure?.errors ?? []) }];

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
    if (result.ok) {
      return { ok: true, scene };
    }

    lastFailure = { status: 422, errors: result.errors };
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
