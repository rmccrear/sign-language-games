import { describe, expect, test } from 'bun:test';
import { GENRES } from './genres';
import {
  PLOT_FORMULAS,
  fillSlots,
  pickSlots,
  plotFormulasFor,
  validatePlotFormula,
  type PlotFormula,
} from './plot-formulas';

const BASE = PLOT_FORMULAS[0]!;

/** Every text a reader sees filled in: situations, moves and endings. */
function textsOf(formula: PlotFormula): string[] {
  return [
    ...formula.beats.flatMap((beat) => [
      beat.situation,
      ...beat.moves.flatMap((move) => [move.action, move.result]),
    ]),
    ...formula.endings.map((ending) => ending.text),
  ];
}

/** A slot name the formula does not use yet. */
function freshSlotName(formula: PlotFormula): string {
  const names = new Set(Object.keys(formula.slots));
  let name = 'extraSlot';
  while (names.has(name)) name += 'x';
  return name;
}

function nonEndingBeat(formula: PlotFormula) {
  const beat = formula.beats.find((entry) => entry.role !== 'ending');
  if (!beat) throw new Error(`formula ${formula.id} has no non-ending beat`);
  return beat;
}

describe('plot formulas', () => {
  test('there are 4 formulas for every genre', () => {
    for (const genre of GENRES) {
      expect(plotFormulasFor(genre.id).length).toBe(4);
    }
  });

  test('ids are unique overall', () => {
    const ids = PLOT_FORMULAS.map((formula) => formula.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('every bundled formula is valid', () => {
    for (const formula of PLOT_FORMULAS) {
      expect(validatePlotFormula(formula)).toEqual([]);
    }
  });

  test('pickSlots fills every text and leaves no braces', () => {
    for (const random of [() => 0, () => 0.999999]) {
      for (const formula of PLOT_FORMULAS) {
        const values = pickSlots(formula, random);
        for (const text of textsOf(formula)) {
          const filled = fillSlots(text, values);
          expect(filled.includes('{') || filled.includes('}')).toBe(false);
        }
      }
    }
  });

  test('fillSlots throws for a missing slot and for {toString}', () => {
    expect(() => fillSlots('Hello {name}!', {})).toThrow(/name/);
    expect(() => fillSlots('Hello {toString}!', { name: 'Ada' })).toThrow(/toString/);
  });

  test('validatePlotFormula catches an unknown placeholder', () => {
    const broken = structuredClone(BASE);
    const name = freshSlotName(broken);
    broken.beats[0]!.situation += ` {${name}}`;
    const errors = validatePlotFormula(broken);
    expect(errors.some((error) => error.includes(`{${name}}`))).toBe(true);
  });

  test('validatePlotFormula catches an unused slot', () => {
    const broken = structuredClone(BASE);
    const name = freshSlotName(broken);
    broken.slots[name] = ['one', 'two', 'three', 'four', 'five', 'six'];
    const errors = validatePlotFormula(broken);
    expect(errors.some((error) => error.includes(name))).toBe(true);
  });

  test('validatePlotFormula catches a repeated category', () => {
    const broken = structuredClone(BASE);
    const beat = nonEndingBeat(broken);
    beat.moves[1]!.category = beat.moves[0]!.category;
    const errors = validatePlotFormula(broken);
    expect(errors.some((error) => error.includes('category'))).toBe(true);
  });

  test('validatePlotFormula catches a missing move', () => {
    const broken = structuredClone(BASE);
    const beat = nonEndingBeat(broken);
    beat.moves.splice(1, 1);
    const errors = validatePlotFormula(broken);
    expect(errors.some((error) => error.includes('moves'))).toBe(true);
  });

  test('validatePlotFormula catches beats out of order', () => {
    const broken = structuredClone(BASE);
    const first = broken.beats[0]!;
    broken.beats[0] = broken.beats[1]!;
    broken.beats[1] = first;
    const errors = validatePlotFormula(broken);
    expect(errors.some((error) => error.includes('order'))).toBe(true);
  });
});
