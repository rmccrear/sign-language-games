import { isGenreId, type GenreId } from './genres';
import data from './plot-formulas.json';

export type PlotBeatRole = 'hook' | 'complication' | 'discovery' | 'climax' | 'ending';

/** The beats every formula has, in the order they must appear. */
export const PLOT_BEAT_ROLES: readonly PlotBeatRole[] = [
  'hook',
  'complication',
  'discovery',
  'climax',
  'ending',
];

export interface PlotMove {
  category: string;
  action: string;
  result: string;
}

export interface PlotBeat {
  role: PlotBeatRole;
  situation: string;
  moves: PlotMove[];
}

export interface PlotFormula {
  id: string;
  genre: GenreId;
  title: string;
  pattern: string;
  summary: string;
  /** Slot name -> the options it may be filled with. */
  slots: Record<string, string[]>;
  beats: PlotBeat[];
  endings: { id: string; text: string }[];
}

/** Every bundled formula, straight from plot-formulas.json. */
export const PLOT_FORMULAS: readonly PlotFormula[] = data as unknown as readonly PlotFormula[];

export function plotFormulasFor(genre: GenreId): PlotFormula[] {
  return PLOT_FORMULAS.filter((formula) => formula.genre === genre);
}

/** Picks one option per slot, staying in range for any random() value. */
export function pickSlots(
  formula: PlotFormula,
  random: () => number = Math.random,
): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [name, options] of Object.entries(formula.slots)) {
    if (options.length === 0) continue;
    const index = Math.max(0, Math.min(options.length - 1, Math.floor(random() * options.length)));
    const option = options[index];
    if (option !== undefined) values[name] = option;
  }
  return values;
}

/** Replaces every {name} in text with values[name]; throws if a slot has no value. */
export function fillSlots(text: string, values: Readonly<Record<string, string>>): string {
  return text.replace(/\{([^{}]*)\}/g, (_match, name: string) => {
    if (!Object.hasOwn(values, name)) throw new Error(`No value for slot {${name}}`);
    return values[name] as string;
  });
}

function isBlank(value: unknown): boolean {
  return typeof value !== 'string' || value.trim().length === 0;
}

function placeholdersIn(text: unknown): string[] {
  if (typeof text !== 'string') return [];
  return [...text.matchAll(/\{([^{}]*)\}/g)].map((match) => match[1] ?? '');
}

/** Returns a list of problems; an empty list means the formula is valid. */
export function validatePlotFormula(formula: PlotFormula, categories?: readonly string[]): string[] {
  const errors: string[] = [];
  const id = typeof formula.id === 'string' ? formula.id.trim() : '';
  const report = (message: string) => errors.push(`${id || '(no id)'}: ${message}`);

  if (id.length === 0) report('blank id');
  if (!isGenreId(formula.genre)) report(`unknown genre "${String(formula.genre)}"`);
  if (isBlank(formula.title)) report('blank title');
  if (isBlank(formula.pattern)) report('blank pattern');
  if (isBlank(formula.summary)) report('blank summary');

  const slots = formula.slots ?? {};
  const slotNames = Object.keys(slots);
  if (slotNames.length < 3 || slotNames.length > 5) {
    report(`has ${slotNames.length} slots (expected 3 to 5)`);
  }
  for (const name of slotNames) {
    const options = slots[name] ?? [];
    if (options.length < 6 || options.length > 8) {
      report(`slot "${name}" has ${options.length} options (expected 6 to 8)`);
    }
    const seen = new Set<string>();
    for (const option of options) {
      const text = typeof option === 'string' ? option.trim() : '';
      if (text.length === 0) report(`slot "${name}" has a blank option`);
      else if (seen.has(text)) report(`slot "${name}" repeats option "${text}"`);
      else seen.add(text);
    }
  }

  const used = new Set<string>();
  const checkText = (text: unknown, where: string) => {
    for (const name of placeholdersIn(text)) {
      if (Object.hasOwn(slots, name)) used.add(name);
      else report(`${where} uses unknown placeholder {${name}}`);
    }
  };

  const beats = formula.beats ?? [];
  const roles = beats.map((beat) => beat.role).join(', ');
  const inOrder =
    beats.length === PLOT_BEAT_ROLES.length &&
    beats.every((beat, index) => beat.role === PLOT_BEAT_ROLES[index]);
  if (!inOrder) {
    report(`beats must be ${PLOT_BEAT_ROLES.join(', ')} in that order (got ${roles || 'none'})`);
  }
  for (const beat of beats) {
    const where = `beat "${beat.role}"`;
    if (isBlank(beat.situation)) report(`${where} has a blank situation`);
    checkText(beat.situation, where);
    const moves = beat.moves ?? [];
    if (beat.role === 'ending') {
      if (moves.length > 0) report(`${where} must not have moves`);
    } else if (moves.length !== 4) {
      report(`${where} has ${moves.length} moves (expected 4)`);
    }
    const seenCategories = new Set<string>();
    for (const move of moves) {
      if (isBlank(move.action)) report(`${where} has a blank action`);
      if (isBlank(move.result)) report(`${where} has a blank result`);
      checkText(move.action, `${where} action`);
      checkText(move.result, `${where} result`);
      if (seenCategories.has(move.category)) report(`${where} repeats category "${move.category}"`);
      seenCategories.add(move.category);
      if (categories && !categories.includes(move.category)) {
        report(`${where} has category "${move.category}" outside ${categories.join(', ')}`);
      }
    }
  }

  const endings = formula.endings ?? [];
  if (endings.length !== 3) report(`has ${endings.length} endings (expected 3)`);
  const endingIds = new Set<string>();
  for (const ending of endings) {
    if (endingIds.has(ending.id)) report(`repeats ending id "${ending.id}"`);
    endingIds.add(ending.id);
    if (isBlank(ending.text)) report(`ending "${ending.id}" has blank text`);
    checkText(ending.text, `ending "${ending.id}"`);
  }

  for (const name of slotNames) {
    if (!used.has(name)) report(`slot "${name}" is never used`);
  }
  for (const name of placeholdersIn(formula.summary)) {
    report(`summary must not use placeholder {${name}}`);
  }

  return errors;
}
