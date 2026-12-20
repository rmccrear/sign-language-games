export * from './chatty-types';
export * from './worlds/types';

import {
  PLOT_FORMULAS,
  fillSlots,
  pickSlots,
  plotFormulasFor,
  type PlotFormula,
  type PlotMove,
} from './plot-formulas';
import { CHOICE_IDS, isSameOption, validateScene, type StoryChoiceId } from './story';
import {
  CHATTY_LIMITS,
  type ChattyChoice,
  type ChattyEnding,
  type ChattyMove,
  type ChattyScene,
  type ChattyState,
  type ChoicePlan,
  type TurnPlan,
} from './chatty-types';
import { STORY_PARTS, type StoryPart, type WorldId, type WorldPack } from './worlds/types';
import { fantasyWorld } from './worlds/fantasy';
import { spaceWorld } from './worlds/space';

const BLOCKED_WORDS = [
  'gun', 'guns', 'knife', 'sword', 'swords', 'kill', 'kills', 'killed', 'killing',
  'blood', 'bloody', 'dead', 'death', 'murder', 'die', 'dies', 'died', 'stab', 'stabs',
  'shoot', 'shoots', 'bomb', 'weapon', 'weapons', 'corpse', 'hell', 'damn', 'sex',
  'sexy', 'naked', 'drunk', 'beer', 'wine', 'cigarette', 'drugs', 'stupid', 'idiot', 'hate',
];
const BLOCKED_RE = new RegExp(`\\b(?:${BLOCKED_WORDS.join('|')})\\b`, 'i');
const CUE_FILLERS = new Set([
  'all', 'also', 'and', 'any', 'are', 'around', 'away', 'about', 'after', 'again',
  'back', 'before', 'but', 'can', 'could', 'did', 'does', 'down',
]);
const WORD_RE = /(?<![a-z'])[a-z]{3,}(?![a-z'])/gi;
const MOVES: readonly string[] = ['plot', 'chat', 'explore', 'travel'];

const collapse = (text: string): string => text.replace(/\s+/g, ' ').trim();
const clip = (text: string, limit: number): string => (text.length <= limit ? text : text.slice(0, limit));
const wordCount = (text: string): number => (text.match(/\S+/g) ?? []).length;
const factKey = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const isBlank = (value: unknown): boolean => typeof value !== 'string' || value.trim().length === 0;

/** A small integer hash of (seed, turn, salt) used to vary the picks. */
function mix(seed: number, turn: number, salt: number): number {
  let x = (Math.imul(seed + 0x9e3779b9, 0x85ebca6b)
    ^ Math.imul(turn + 0x165667b1, 0xc2b2ae35)
    ^ Math.imul(salt + 0x27d4eb2f, 0x165667b1)) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x2545f491) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0x9e3779b1) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

function findPlot(id: string): PlotFormula {
  const formula = PLOT_FORMULAS.find((f) => f.id === id);
  if (!formula) throw new Error(`Unknown plot "${id}"`);
  return formula;
}

/** The bundled worlds. */
export const WORLDS: readonly WorldPack[] = [fantasyWorld, spaceWorld];

/** True when the value names one of the bundled worlds. */
export function isWorldId(value: unknown): value is WorldId {
  return value === 'fantasy' || value === 'space';
}

/** The world pack with this id. */
export function getWorld(id: WorldId): WorldPack {
  return WORLDS.find((w) => w.id === id)!;
}

/** Returns a list of problems; an empty list means the world is valid. */
export function validateWorld(world: WorldPack): string[] {
  const errors: string[] = [];
  const add = (message: string) => errors.push(message);
  if (isBlank(world.id)) add('world id is blank');
  for (const field of ['title', 'emoji', 'blurb', 'core', 'startPlace'] as const) {
    if (isBlank(world[field])) add(`world "${String(world.id)}" ${field} is blank`);
  }

  const placeIds = new Set<string>();
  for (const place of world.places) {
    if (isBlank(place.id)) { add('a place has a blank id'); continue; }
    if (placeIds.has(place.id)) add(`place id "${place.id}" is used twice`);
    placeIds.add(place.id);
    if (isBlank(place.name)) add(`place "${place.id}" name is blank`);
    if (isBlank(place.emoji)) add(`place "${place.id}" emoji is blank`);
    for (const part of STORY_PARTS) {
      if (isBlank(place.lore[part])) add(`place "${place.id}" lore "${part}" is blank`);
    }
  }
  for (const place of world.places) {
    if (isBlank(place.id)) continue;
    for (const exit of place.exits) {
      if (isBlank(exit)) add(`place "${place.id}" has a blank exit`);
      else if (exit === place.id) add(`place "${place.id}" exit leads to itself`);
      else if (!placeIds.has(exit)) add(`place "${place.id}" exit "${exit}" does not exist`);
    }
    if (place.exits.length < 2) add(`place "${place.id}" has ${place.exits.length} exits (needs at least 2)`);
  }

  const charIds = new Set<string>();
  const homes = new Set<string>();
  for (const c of world.characters) {
    if (isBlank(c.id)) { add('a character has a blank id'); continue; }
    if (charIds.has(c.id)) add(`character id "${c.id}" is used twice`);
    charIds.add(c.id);
    if (isBlank(c.name)) add(`character "${c.id}" name is blank`);
    if (isBlank(c.voice)) add(`character "${c.id}" voice is blank`);
    if (isBlank(c.home)) add(`character "${c.id}" home is blank`);
    else if (!placeIds.has(c.home)) add(`character "${c.id}" home "${c.home}" does not exist`);
    else homes.add(c.home);
    for (const part of STORY_PARTS) {
      if (isBlank(c.lore[part])) add(`character "${c.id}" lore "${part}" is blank`);
    }
  }
  for (const id of placeIds) if (!homes.has(id)) add(`place "${id}" has no character`);

  const oddityIds = new Set<string>();
  for (const oddity of world.oddities) {
    if (isBlank(oddity.id)) { add('an oddity has a blank id'); continue; }
    if (oddityIds.has(oddity.id)) add(`oddity id "${oddity.id}" is used twice`);
    oddityIds.add(oddity.id);
    for (const field of ['text', 'action', 'result'] as const) {
      if (isBlank(oddity[field])) add(`oddity "${oddity.id}" ${field} is blank`);
    }
  }
  if (!isBlank(world.startPlace) && !placeIds.has(world.startPlace)) {
    add(`startPlace "${world.startPlace}" does not exist`);
  }
  return errors;
}

/** The plot formulas belonging to a world. */
export function worldPlots(world: WorldId): PlotFormula[] {
  return plotFormulasFor(world);
}

/** Which part of the story a beat belongs to. */
export function partOfBeat(beat: number): StoryPart {
  return beat <= 0 ? 'beginning' : beat <= 2 ? 'middle' : 'end';
}

/** Picks a plot by id and fills its slots; throws on an unknown id. */
export function beginPlot(
  plotId: string,
  random: () => number = Math.random,
): { plot: string; slots: Record<string, string> } {
  const formula = findPlot(plotId);
  return { plot: formula.id, slots: pickSlots(formula, random) };
}

/** Starts a fresh game in a world, in the given part of the story. */
export function startChatty(
  world: WorldId,
  part: StoryPart,
  random: () => number = Math.random,
): ChattyState {
  const seed = Math.min(999999, Math.max(0, Math.floor(random() * 1e6)));
  const plots = worldPlots(world);
  const formula = plots[Math.floor(random() * plots.length)] ?? plots[0]!;
  return {
    v: 1,
    world,
    seed,
    place: getWorld(world).startPlace,
    plot: formula.id,
    slots: pickSlots(formula, random),
    beat: part === 'beginning' ? 0 : part === 'middle' ? 1 : 3,
    staged: true,
    away: 0,
    turn: 0,
    met: [],
    done: [],
    facts: [],
    last: null,
  };
}

/** The filled situations of the beats already played; '' before the first. */
export function recap(state: ChattyState): string {
  const formula = findPlot(state.plot);
  return formula.beats
    .slice(0, Math.max(0, state.beat))
    .map((beat) => fillSlots(beat.situation, state.slots))
    .join(' ');
}

/** Everything needed to write one scene; pure, and never reads later beats. */
export function planTurn(state: ChattyState): TurnPlan {
  if (state.beat >= 4) throw new Error('The plot is over');
  const pack = getWorld(state.world);
  const formula = findPlot(state.plot);
  const beat = formula.beats[state.beat]!;
  const situation = fillSlots(beat.situation, state.slots);
  const part = partOfBeat(state.beat);
  const kind: 'plot' | 'wander' = state.staged ? 'plot' : 'wander';
  const place = pack.places.find((p) => p.id === state.place) ?? pack.places[0]!;
  const exitId = place.exits[mix(state.seed, state.turn, 1) % place.exits.length];
  const destination = pack.places.find((p) => p.id === exitId) ?? place;
  const here = pack.characters.filter((c) => c.home === place.id);
  const character = here.length > 0
    ? here[mix(state.seed, state.turn, 2) % here.length]!
    : pack.characters[0]!;
  const oddity = pack.oddities[(state.seed + state.turn) % pack.oddities.length]!;

  const material = kind === 'plot'
    ? [situation]
    : [
      `${place.name}: ${place.lore[part]}`,
      `${character.name} (${character.voice}) says things like: "${character.lore[part]}"`,
      `Unfinished business, only to hint at: ${situation}`,
    ];
  const prompt = kind === 'plot'
    ? `${situation} What do you do?`
    : place.id === 'the-pip'
      ? `You are on board the Pip. ${place.lore[part]} ${character.name} says, "${character.lore[part]}" What do you do?`
      : `You are at ${place.name}. ${place.lore[part]} ${character.name} says, "${character.lore[part]}" What do you do?`;

  const draft: Omit<ChoicePlan, 'id'>[] = [];
  if (kind === 'plot') {
    const reserved = new Set(['explore', 'travel', 'chat', 'back to the story']);
    const category = (move: PlotMove) => move.category.replace(/-/g, ' ');
    const moves = beat.moves;
    const start = mix(state.seed, state.turn, 3) % Math.max(1, moves.length);
    const ordered = Array.from({ length: moves.length }, (_, k) => moves[(start + k) % moves.length]!);
    const free = ordered.filter((m) => !reserved.has(factKey(category(m))));
    for (const move of (free.length >= 2 ? free : ordered).slice(0, 2)) {
      const action = fillSlots(move.action, state.slots);
      const result = fillSlots(move.result, state.slots);
      draft.push({
        move: 'plot',
        intent: category(move),
        brief: `deal with the plot: ${action}`,
        text: action,
        result,
      });
    }
  } else {
    draft.push({
      move: 'plot',
      intent: 'back to the story',
      text: 'Pick up your adventure again.',
      result: 'You hurry back to where you left off.',
      brief: 'go back to the unfinished business',
    });
    draft.push({
      move: 'chat',
      intent: 'chat',
      text: `Chat with ${character.name}.`,
      result: `${character.name} is glad of the company.`,
      brief: `talk to ${character.name}, asking about what they just said`,
    });
  }
  draft.push({
    move: 'explore',
    intent: 'explore',
    brief: `look into something odd nearby: ${oddity.text}`,
    text: oddity.action,
    result: oddity.result,
  });
  draft.push({
    move: 'travel',
    intent: 'travel',
    brief: `leave and go to ${destination.name}`,
    text: `Set off for ${destination.name}.`,
    result: `Off you go to ${destination.name}.`,
  });

  const choices: ChoicePlan[] = draft
    .map((choice, index) => ({ choice, key: mix(state.seed, state.turn, 30 + index) }))
    .sort((a, b) => a.key - b.key)
    .map(({ choice }, index) => ({ ...choice, id: CHOICE_IDS[index]! }));

  return {
    id: `${state.world}-${state.turn}-${state.plot}`,
    part,
    kind,
    place,
    destination,
    character,
    oddity,
    material,
    prompt,
    choices,
  };
}

/** One telling word per letter A-D from the four texts, or null. */
export function findCues(texts: readonly string[]): string[] | null {
  if (texts.length !== 4) return null;
  const cues: string[] = [];
  for (let i = 0; i < 4; i += 1) {
    const text = texts[i];
    if (typeof text !== 'string') return null;
    const words = text.match(WORD_RE) ?? [];
    const cue = words.find(
      (word) => word.charAt(0).toUpperCase() === CHOICE_IDS[i] && !CUE_FILLERS.has(word.toLowerCase()),
    );
    if (!cue) return null;
    cues.push(cue);
  }
  return cues;
}

/** A scene filled in from the plan's own wording, with no model. */
export function readyScene(plan: TurnPlan): ChattyScene {
  const cues = findCues(plan.choices.map((choice) => choice.text));
  const choices: ChattyChoice[] = plan.choices.map((choice, index) => ({
    id: choice.id,
    intent: choice.intent,
    text: choice.text,
    nextSceneId: 'next',
    move: choice.move,
    result: choice.result,
    ...(cues ? { cue: cues[index]! } : {}),
  }));
  return { id: plan.id, prompt: plan.prompt, choices, remember: [], source: 'ready' };
}

/** True when the text uses a telling word of the place's name ("cliffs" for "the Windy Cliffs"). */
function namesPlace(text: string, place: string): boolean {
  const said = new Set(text.toLowerCase().match(/[a-z]+/g) ?? []);
  return (place.toLowerCase().match(/[a-z]+/g) ?? []).some(
    (word) => word.length > 2 && word !== 'the' && said.has(word),
  );
}

/** Checks a model reply against the plan and our rules. */
export function sceneFromModel(
  raw: unknown,
  plan: TurnPlan,
): { ok: true; scene: ChattyScene } | { ok: false; errors: string[] } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, errors: ['The reply is not an object.'] };
  }
  const reply = raw as Record<string, unknown>;
  const errors: string[] = [];
  const prompt = typeof reply.prompt === 'string' ? collapse(reply.prompt) : '';
  if (prompt === '') errors.push('The prompt is blank.');
  else {
    if (wordCount(prompt) > 80) errors.push(`The prompt is over 80 words (${wordCount(prompt)} words).`);
    if (BLOCKED_RE.test(prompt)) errors.push('The prompt uses a blocked word.');
  }

  const texts: string[] = [];
  const results: string[] = [];
  const rawChoices = reply.choices;
  if (!Array.isArray(rawChoices) || rawChoices.length !== 4) {
    errors.push('There must be exactly 4 choices.');
  } else {
    for (let i = 0; i < 4; i += 1) {
      const label = `Choice ${CHOICE_IDS[i]}`;
      const entry: unknown = rawChoices[i];
      if (typeof entry !== 'object' || entry === null) { errors.push(`${label} is not an object.`); continue; }
      const source = entry as Record<string, unknown>;
      const text = typeof source.text === 'string' ? collapse(source.text) : '';
      const result = typeof source.result === 'string' ? collapse(source.result) : '';
      if (text === '') errors.push(`${label} has blank text.`);
      else if (wordCount(text) > 25) errors.push(`${label} text is over 25 words.`);
      else if (BLOCKED_RE.test(text)) errors.push(`${label} text uses a blocked word.`);
      if (result === '') errors.push(`${label} has a blank result.`);
      else if (wordCount(result) > 35) errors.push(`${label} result is over 35 words.`);
      else if (BLOCKED_RE.test(result)) errors.push(`${label} result uses a blocked word.`);
      texts.push(text);
      results.push(result);
    }
  }
  if (texts.length === 4) {
    for (let i = 0; i < 4; i += 1) {
      for (let j = i + 1; j < 4; j += 1) {
        if (isSameOption(texts[i]!, texts[j]!)) {
          errors.push(`Choices ${CHOICE_IDS[i]} and ${CHOICE_IDS[j]} say the same thing.`);
        }
      }
    }
  }
  if (errors.length > 0) return { ok: false, errors };

  // A travel choice must say where it goes, because the game really moves the player.
  const travel = plan.choices.findIndex((choice) => choice.move === 'travel');
  if (travel >= 0 && !namesPlace(texts[travel]!, plan.destination.name)) {
    texts[travel] = plan.choices[travel]!.text;
    results[travel] = plan.choices[travel]!.result;
  }

  const finalPrompt = prompt.endsWith('?') ? prompt : `${prompt} What do you do?`;
  const cues = findCues(texts);
  const choices: ChattyChoice[] = plan.choices.map((planned, index) => ({
    id: planned.id,
    intent: planned.intent,
    text: texts[index]!,
    nextSceneId: 'next',
    move: planned.move,
    result: results[index]!,
    ...(cues ? { cue: cues[index]! } : {}),
  }));
  const remembered = Array.isArray(reply.remember) ? reply.remember.slice(0, 2) : [];
  const scene: ChattyScene = {
    id: plan.id,
    prompt: finalPrompt,
    choices,
    remember: addFacts([], remembered as unknown[]),
    source: 'live',
  };
  const checked = validateScene(scene);
  return checked.ok ? { ok: true, scene } : { ok: false, errors: checked.errors };
}

/** Adds facts: cleaned, clipped, de-duplicated, blocked-free, newest kept. */
export function addFacts(existing: readonly string[], added: readonly unknown[]): string[] {
  const facts: string[] = [];
  const seen = new Set<string>();
  const consider = (value: unknown): void => {
    if (typeof value !== 'string') return;
    const text = collapse(value);
    if (text === '' || BLOCKED_RE.test(text)) return;
    const fact = clip(text, CHATTY_LIMITS.factLength);
    const key = factKey(fact);
    if (key === '' || seen.has(key)) return;
    seen.add(key);
    facts.push(fact);
  };
  for (const fact of existing) consider(fact);
  for (const fact of added) consider(fact);
  return facts.slice(-CHATTY_LIMITS.facts);
}

/** Plays one choice and returns the next state. */
export function advance(state: ChattyState, scene: ChattyScene, choiceId: StoryChoiceId): ChattyState {
  const choice = scene.choices.find((c) => c.id === choiceId);
  if (!choice) throw new Error(`Unknown choice id "${choiceId}"`);
  const base: ChattyState = {
    ...state,
    turn: state.turn + 1,
    facts: addFacts(state.facts, scene.remember),
    last: { prompt: scene.prompt, choice: choice.text, result: choice.result, move: choice.move },
  };
  if (choice.move === 'plot') {
    return { ...base, away: 0, staged: true, beat: state.staged ? state.beat + 1 : state.beat };
  }
  const plan = state.beat < 4 ? planTurn(state) : null;
  let met = state.met;
  let place = state.place;
  if (choice.move === 'chat' && plan) {
    const id = plan.character.id;
    if (!met.includes(id)) met = [...met, id];
  }
  if (choice.move === 'travel' && plan) place = plan.destination.id;
  const away = state.away + 1;
  return { ...base, away, staged: away >= CHATTY_LIMITS.away, met, place };
}

/** The ending of the current plot, or null while the plot still runs. */
export function endingOf(state: ChattyState): ChattyEnding | null {
  if (state.beat < 4) return null;
  const formula = findPlot(state.plot);
  const ending = formula.endings[mix(state.seed, state.turn, 99) % formula.endings.length]!;
  return {
    id: `chatty-${state.plot}-${ending.id}`,
    title: formula.title,
    text: `${fillSlots(formula.beats[4]!.situation, state.slots)} ${fillSlots(ending.text, state.slots)}`,
  };
}

/** After an ending: a fresh plot in the same world. */
export function nextPlot(state: ChattyState, random: () => number = Math.random): ChattyState {
  const plots = worldPlots(state.world);
  const finished = state.plot;
  let done = [...state.done, finished];
  let pool = plots.filter((formula) => !done.includes(formula.id));
  if (pool.length === 0) {
    done = [finished];
    pool = plots.filter((formula) => formula.id !== finished);
  }
  const formula = pool[Math.floor(random() * pool.length)] ?? pool[0]!;
  const finishedTitle = findPlot(finished).title;
  return {
    v: 1,
    world: state.world,
    seed: state.seed,
    place: state.place,
    plot: formula.id,
    slots: pickSlots(formula, random),
    beat: 0,
    staged: true,
    away: 0,
    turn: state.turn + 1,
    met: state.met,
    done,
    facts: addFacts(state.facts, [`You finished the adventure "${finishedTitle}".`]),
    last: null,
  };
}

/** Checks a saved game or API request against our own material. */
export function normalizeChattyState(raw: unknown): ChattyState | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const source = raw as Record<string, unknown>;
  if (source.v !== 1) return null;
  const world = source.world;
  if (!isWorldId(world)) return null;
  const pack = getWorld(world);
  const plots = worldPlots(world);
  const seed = source.seed;
  if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 0 || seed > 999999) return null;
  const place = source.place;
  if (typeof place !== 'string' || !pack.places.some((p) => p.id === place)) return null;
  const plotId = source.plot;
  if (typeof plotId !== 'string') return null;
  const formula = plots.find((f) => f.id === plotId);
  if (!formula) return null;
  const rawSlots = source.slots;
  if (typeof rawSlots !== 'object' || rawSlots === null || Array.isArray(rawSlots)) return null;
  const given = rawSlots as Record<string, unknown>;
  const slots: Record<string, string> = {};
  for (const [name, options] of Object.entries(formula.slots)) {
    const value = given[name];
    if (typeof value !== 'string' || !options.includes(value)) return null;
    slots[name] = value;
  }
  const beat = source.beat;
  if (typeof beat !== 'number' || !Number.isInteger(beat) || beat < 0 || beat > 4) return null;
  const turn = source.turn;
  const away = source.away;
  for (const value of [turn, away]) {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || !Number.isSafeInteger(value)) {
      return null;
    }
  }
  if (typeof source.staged !== 'boolean') return null;
  const knownIds = (value: unknown, known: readonly string[]): string[] => (Array.isArray(value)
    ? [...new Set(value.filter((item): item is string => typeof item === 'string' && known.includes(item)))]
    : []);
  const met = knownIds(source.met, pack.characters.map((c) => c.id));
  const done = knownIds(source.done, plots.map((f) => f.id));
  const facts = addFacts([], Array.isArray(source.facts) ? (source.facts as unknown[]) : []);

  let last: ChattyState['last'] = null;
  const rawLast = source.last;
  if (typeof rawLast === 'object' && rawLast !== null && !Array.isArray(rawLast)) {
    const l = rawLast as Record<string, unknown>;
    const prompt = l.prompt;
    const choice = l.choice;
    const result = l.result;
    const move = l.move;
    if (
      typeof prompt === 'string' && typeof choice === 'string' && typeof result === 'string'
      && typeof move === 'string' && MOVES.includes(move)
      && prompt.trim() !== '' && choice.trim() !== '' && result.trim() !== ''
    ) {
      last = {
        prompt: clip(collapse(prompt), CHATTY_LIMITS.lastPrompt),
        choice: clip(collapse(choice), CHATTY_LIMITS.lastText),
        result: clip(collapse(result), CHATTY_LIMITS.lastText),
        move: move as ChattyMove,
      };
    }
  }

  return {
    v: 1,
    world,
    seed,
    place,
    plot: formula.id,
    slots,
    beat,
    staged: source.staged,
    away: away as number,
    turn: turn as number,
    met,
    done,
    facts,
    last,
  };
}
