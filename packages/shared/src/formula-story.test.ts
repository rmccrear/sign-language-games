import { describe, expect, test } from 'bun:test';

import {
  FORMULA_SCENES,
  chooseFormulaMove,
  formulaEnding,
  formulaScene,
  formulaTitle,
  isFormulaSceneId,
  startFormulaStory,
  type FormulaStory,
} from './formula-story';
import { GENRES } from './genres';
import { PLOT_FORMULAS, pickSlots, plotFormulasFor } from './plot-formulas';
import { CHOICE_IDS, splitCue, validateScene, type StoryChoiceId } from './story';

/** A repeatable stand-in for Math.random. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** Every formula with several different picks for its blanks. */
function everyStory(picksPerFormula = 12): FormulaStory[] {
  const random = seeded(7);
  return PLOT_FORMULAS.flatMap((formula) =>
    Array.from({ length: picksPerFormula }, () => ({
      formulaId: formula.id,
      slots: pickSlots(formula, random),
      beat: 0,
      lastResult: null,
      endingId: (formula.endings[Math.floor(random() * formula.endings.length)] ?? formula.endings[0]!).id,
    })),
  );
}

describe('formulaScene', () => {
  test('every beat of every formula is a valid scene with no blanks left', () => {
    for (const start of everyStory()) {
      let story = start;
      for (let beat = 0; beat < FORMULA_SCENES; beat += 1) {
        const scene = formulaScene(story);
        expect(isFormulaSceneId(scene.id)).toBe(true);
        expect(scene.prompt).not.toMatch(/[{}]/);
        expect(scene.prompt).toMatch(/\?$/);
        // validateScene wants cues on all four or none; formula cues may be on some.
        const withoutCues = { ...scene, choices: scene.choices.map(({ cue: _cue, ...rest }) => rest) };
        expect(validateScene(withoutCues)).toEqual({ ok: true });
        for (const choice of scene.choices) {
          expect(choice.text).not.toMatch(/[{}]/);
          expect(choice.intent).not.toContain('-');
          expect(choice.word).toBeUndefined();
          if (choice.cue !== undefined) {
            expect(choice.cue.charAt(0).toUpperCase()).toBe(choice.id);
            expect(splitCue(choice.text, choice.cue)?.match).toBe(choice.cue);
          }
        }
        story = chooseFormulaMove(story, CHOICE_IDS[beat % CHOICE_IDS.length] as StoryChoiceId);
      }
    }
  });

  test('is the same scene every time for the same story', () => {
    const story = everyStory(1)[0] as FormulaStory;
    expect(formulaScene(story)).toEqual(formulaScene(story));
  });

  test('offers all four of the beat\'s moves', () => {
    for (const story of everyStory(2)) {
      const formula = PLOT_FORMULAS.find((entry) => entry.id === story.formulaId)!;
      const intents = formulaScene(story).choices.map((choice) => choice.intent).sort();
      const categories = formula.beats[0]!.moves.map((move) => move.category.replace(/-/g, ' ')).sort();
      expect(intents).toEqual(categories);
    }
  });

  test('a later scene opens with what the last choice led to', () => {
    const story = everyStory(1)[0] as FormulaStory;
    const next = chooseFormulaMove(story, 'C');
    expect(next.beat).toBe(1);
    expect(next.lastResult).toBeTruthy();
    expect(formulaScene(next).prompt.startsWith(next.lastResult as string)).toBe(true);
  });

  test('throws once the story is past its last scene', () => {
    let story = everyStory(1)[0] as FormulaStory;
    for (let beat = 0; beat < FORMULA_SCENES; beat += 1) story = chooseFormulaMove(story, 'A');
    expect(() => formulaScene(story)).toThrow();
  });

  test('gives most choices a cue', () => {
    let cues = 0;
    let choices = 0;
    for (const start of everyStory()) {
      let story = start;
      for (let beat = 0; beat < FORMULA_SCENES; beat += 1) {
        for (const choice of formulaScene(story).choices) {
          choices += 1;
          if (choice.cue) cues += 1;
        }
        story = chooseFormulaMove(story, 'A');
      }
    }
    // Measured at 55% when written: the formulas were not written around A-D.
    expect(cues / choices).toBeGreaterThan(0.45);
  });
});

describe('formulaEnding', () => {
  test('is null until the fourth choice, then closes the story', () => {
    for (const start of everyStory(3)) {
      let story = start;
      for (let beat = 0; beat < FORMULA_SCENES; beat += 1) {
        expect(formulaEnding(story)).toBeNull();
        story = chooseFormulaMove(story, CHOICE_IDS[(beat + 1) % CHOICE_IDS.length] as StoryChoiceId);
      }
      const ending = formulaEnding(story);
      expect(ending).not.toBeNull();
      expect(ending!.title).toBe(formulaTitle(story));
      expect(ending!.text).not.toMatch(/[{}]/);
      expect(ending!.text.startsWith(story.lastResult as string)).toBe(true);
      expect(isFormulaSceneId(ending!.id)).toBe(true);
    }
  });
});

describe('startFormulaStory', () => {
  test('picks a formula of the genre, with every blank filled', () => {
    for (const genre of GENRES) {
      const story = startFormulaStory(genre.id, seeded(3));
      const formula = plotFormulasFor(genre.id).find((entry) => entry.id === story.formulaId);
      expect(formula).toBeDefined();
      expect(Object.keys(story.slots).sort()).toEqual(Object.keys(formula!.slots).sort());
      expect(formula!.endings.map((ending) => ending.id)).toContain(story.endingId);
      expect(story.beat).toBe(0);
    }
  });

  test('plays every formula of a genre before repeating one', () => {
    const random = seeded(11);
    const played: string[] = [];
    for (let i = 0; i < plotFormulasFor('space').length; i += 1) {
      played.push(startFormulaStory('space', random, played).formulaId);
    }
    expect(new Set(played).size).toBe(plotFormulasFor('space').length);
  });

  test('never repeats the story just played, even when all have been played', () => {
    const all = plotFormulasFor('mystery').map((formula) => formula.id);
    const random = seeded(5);
    for (let i = 0; i < 30; i += 1) {
      expect(startFormulaStory('mystery', random, all).formulaId).not.toBe(all[all.length - 1]);
    }
  });
});
