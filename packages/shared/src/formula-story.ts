/**
 * Sign Stories without a model: plays a plot formula (plot-formulas.json) as
 * four scenes and an ending. Everything here is pure, so a story is the same
 * for the same picks.
 */
import type { GenreId } from './genres';
import { fillSlots, pickSlots, plotFormulasFor, PLOT_FORMULAS, type PlotFormula, type PlotMove } from './plot-formulas';
import { CHOICE_IDS, splitCue, type StoryChoice, type StoryChoiceId, type StoryScene } from './story';

/** Where a player is in one formula. `beat` 0-3 is a scene to play; 4 is the ending. */
export interface FormulaStory {
  formulaId: string;
  /** One option per blank, kept for the whole story. */
  slots: Record<string, string>;
  beat: number;
  /** What the last choice led to; opens the next scene. */
  lastResult: string | null;
  endingId: string;
}

/** Scenes with choices: every beat except the ending. */
export const FORMULA_SCENES = 4;

const FORMULA_SCENE_PREFIX = 'formula:';

export function isFormulaSceneId(sceneId: string): boolean {
  return sceneId.startsWith(FORMULA_SCENE_PREFIX);
}

function formulaOf(story: FormulaStory): PlotFormula {
  const formula = PLOT_FORMULAS.find((entry) => entry.id === story.formulaId);
  if (!formula) throw new Error(`Unknown plot formula "${story.formulaId}"`);
  return formula;
}

function pick<T>(items: readonly T[], random: () => number): T {
  const index = Math.max(0, Math.min(items.length - 1, Math.floor(random() * items.length)));
  return items[index] as T;
}

/**
 * Starts a formula of `genre` with fresh picks. `avoid` lists formula ids
 * played lately, so the same plot does not come straight back.
 */
export function startFormulaStory(
  genre: GenreId,
  random: () => number = Math.random,
  avoid: readonly string[] = [],
): FormulaStory {
  const all = plotFormulasFor(genre);
  if (all.length === 0) throw new Error(`No plot formulas for genre "${genre}"`);
  const fresh = all.filter((formula) => !avoid.includes(formula.id));
  const last = avoid[avoid.length - 1];
  const notLast = all.filter((formula) => formula.id !== last);
  const formula = pick(fresh.length > 0 ? fresh : notLast.length > 0 ? notLast : all, random);
  return {
    formulaId: formula.id,
    slots: pickSlots(formula, random),
    beat: 0,
    lastResult: null,
    endingId: pick(formula.endings, random).id,
  };
}

export function formulaTitle(story: FormulaStory): string {
  return formulaOf(story).title;
}

/** Words too plain to be a memory hook ("A for and"). */
const WEAK_CUES = new Set([
  'about', 'after', 'again', 'all', 'along', 'also', 'and', 'another', 'any', 'are', 'around',
  'because', 'been', 'before', 'both', 'but',
  'can', 'could',
  'did', 'does', 'down', 'during',
]);

/** A word of `text` that starts with `letter` and can be highlighted as its cue. */
function cueFor(text: string, letter: StoryChoiceId): string | undefined {
  for (const word of text.match(/[A-Za-z]+/g) ?? []) {
    if (word.charAt(0).toUpperCase() !== letter) continue;
    if (WEAK_CUES.has(word.toLowerCase())) continue;
    const split = splitCue(text, word);
    // splitCue finds the first whole-word match: it must be this word, not an earlier weak one.
    if (split && split.match === word) return word;
  }
  return undefined;
}

/** Every order of four items, first to last: [0,1,2,3] comes first. */
const ORDERS: readonly (readonly number[])[] = (() => {
  const out: number[][] = [];
  const build = (taken: number[], rest: number[]) => {
    if (rest.length === 0) out.push(taken);
    rest.forEach((item, index) => build([...taken, item], rest.filter((_, other) => other !== index)));
  };
  build([], [0, 1, 2, 3]);
  return out;
})();

/** The label under a choice when it has no cue: "be-bold" reads as "be bold". */
function intentOf(move: PlotMove): string {
  return move.category.replace(/-/g, ' ');
}

/**
 * The scene for the story's current beat. The four moves are given the
 * letters A-D in the order that lets the most of them carry a cue: a word of
 * their own text starting with their letter. A move with no such word has no
 * cue, so cues can be on some choices and not others.
 */
export function formulaScene(story: FormulaStory): StoryScene {
  const formula = formulaOf(story);
  const beat = formula.beats[story.beat];
  if (!beat || beat.moves.length !== CHOICE_IDS.length) {
    throw new Error(`Formula "${formula.id}" has no scene at beat ${story.beat}`);
  }
  const texts = beat.moves.map((move) => fillSlots(move.action, story.slots));

  let best: { order: readonly number[]; cues: (string | undefined)[]; count: number } | null = null;
  for (const order of ORDERS) {
    const cues = order.map((move, slot) => cueFor(texts[move] as string, CHOICE_IDS[slot] as StoryChoiceId));
    const count = cues.filter(Boolean).length;
    if (!best || count > best.count) best = { order, cues, count };
  }
  const { order, cues } = best as NonNullable<typeof best>;

  const situation = fillSlots(beat.situation, story.slots);
  const question = formula.genre === 'everyday' ? 'What do you say?' : 'What do you do?';
  const prompt = [story.lastResult, situation, /\?\s*$/.test(situation) ? null : question]
    .filter(Boolean)
    .join(' ');
  const next = formula.beats[story.beat + 1];
  const sceneId = (role: string) => `${FORMULA_SCENE_PREFIX}${formula.id}:${role}`;

  const choices: StoryChoice[] = order.map((moveIndex, slot) => {
    const move = beat.moves[moveIndex] as PlotMove;
    const cue = cues[slot];
    return {
      id: CHOICE_IDS[slot] as StoryChoiceId,
      intent: intentOf(move),
      text: texts[moveIndex] as string,
      nextSceneId: sceneId(next ? next.role : 'ending'),
      ...(cue ? { cue } : {}),
    };
  });
  return { id: sceneId(beat.role), prompt, choices };
}

/** The story after the player picks `choiceId` in its current scene. */
export function chooseFormulaMove(story: FormulaStory, choiceId: StoryChoiceId): FormulaStory {
  const formula = formulaOf(story);
  const choice = formulaScene(story).choices.find((entry) => entry.id === choiceId);
  const move = formula.beats[story.beat]?.moves.find((entry) => intentOf(entry) === choice?.intent);
  if (!move) throw new Error(`Formula "${formula.id}" has no choice ${choiceId} at beat ${story.beat}`);
  return { ...story, beat: story.beat + 1, lastResult: fillSlots(move.result, story.slots) };
}

/** The closing text once every scene is played, or null while the story is still going. */
export function formulaEnding(story: FormulaStory): { id: string; title: string; text: string } | null {
  if (story.beat < FORMULA_SCENES) return null;
  const formula = formulaOf(story);
  const closing = formula.beats[FORMULA_SCENES];
  const ending = formula.endings.find((entry) => entry.id === story.endingId) ?? formula.endings[0];
  const text = [story.lastResult, closing?.situation, ending?.text]
    .filter((part): part is string => !!part)
    .map((part) => fillSlots(part, story.slots))
    .join(' ');
  return { id: `${FORMULA_SCENE_PREFIX}${formula.id}:${ending?.id ?? 'ending'}`, title: formula.title, text };
}
