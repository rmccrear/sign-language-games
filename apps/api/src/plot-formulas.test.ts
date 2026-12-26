import { expect, test } from 'bun:test';
import { PLOT_FORMULAS, validatePlotFormula } from '@sign-language-games/shared/plot-formulas';
import { GENRE_BRIEFS } from './genre-briefs';

for (const formula of PLOT_FORMULAS) {
  test(`${formula.id} only uses categories from its genre brief`, () => {
    const categories = Object.keys(GENRE_BRIEFS[formula.genre].categories);
    expect(validatePlotFormula(formula, categories)).toEqual([]);
  });
}
