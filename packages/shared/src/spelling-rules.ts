/**
 * The rules every spelling story must follow, as readable problems so whoever
 * writes a story can fix it. Used by spelling-story.test.ts and
 * scripts/check-spelling.ts.
 */
import { LETTER_PACKS, type SignLetter } from './hand';
import { splitCue, validateScene, type StoryScene } from './story';

/** `nextSceneId` of the last chapter's choices: the story is over. */
export const SPELLING_END_ID = 'spell-end';

export const SPELLING_CHAPTERS = LETTER_PACKS.length;

/** How many packs a story opens with (A-D alone spell almost nothing). */
const OPENING_PACKS = 2;

const BRANCHES = ['a', 'b', 'c', 'd'];

/** The chapter (1-8) a spelling scene belongs to, or null for any other scene. */
export function spellingChapter(sceneId: string): number | null {
  const match = /^(?:[a-z]+-)?spell-(\d)[a-d]?$/.exec(sceneId);
  return match ? Number(match[1]) : null;
}

/** Every letter a chapter's words may use. */
export function spellingLetters(chapter: number): SignLetter[] {
  return LETTER_PACKS.slice(0, Math.max(OPENING_PACKS, chapter)).flat();
}

/** The letters a chapter adds to the one before it (none in chapter 2). */
export function newSpellingLetters(chapter: number): SignLetter[] {
  return chapter === 1
    ? spellingLetters(1)
    : spellingLetters(chapter).slice(spellingLetters(chapter - 1).length);
}

/** The scene ids of a chapter: one scene when odd, four branches when even. */
export function spellingSceneIds(prefix: string, chapter: number): string[] {
  return chapter % 2 === 1
    ? [`${prefix}${chapter}`]
    : BRANCHES.map((branch) => `${prefix}${chapter}${branch}`);
}

/** Every rule `scenes` breaks. They must be exactly the given chapters of the story `prefix` names. */
export function spellingProblems(
  scenes: readonly StoryScene[],
  prefix: string,
  chapters: readonly number[],
): string[] {
  const out: string[] = [];
  const expectedIds = chapters.flatMap((chapter) => spellingSceneIds(prefix, chapter));
  if (scenes.map((s) => s.id).join() !== expectedIds.join()) {
    out.push(`scene ids must be exactly, in order: ${expectedIds.join(', ')}`);
  }
  const used = new Set<string>();
  for (const scene of scenes) {
    const chapter = spellingChapter(scene.id);
    if (chapter === null) continue;
    const fresh = newSpellingLetters(chapter) as readonly string[];
    const valid = validateScene(scene, spellingLetters(chapter));
    if (!valid.ok) out.push(...valid.errors);
    if (scene.prompt.length < 40 || scene.prompt.length > 220) {
      out.push(`${scene.id}: prompt must be 40-220 characters, is ${scene.prompt.length}`);
    }
    scene.choices.forEach((choice, i) => {
      const at = `${scene.id} choice ${choice.id}`;
      const word = choice.word ?? '';
      if (!/^[A-Z]{3,6}$/.test(word)) out.push(`${at}: word "${word}" must be 3-6 capital letters`);
      if (chapter > 2 && ![...word].some((l) => fresh.includes(l))) {
        out.push(`${at}: word "${word}" must use at least one of this chapter's new letters ${fresh.join(' ')}`);
      }
      if (used.has(word)) out.push(`${at}: word "${word}" is already used; every word must be different`);
      used.add(word);
      if (!splitCue(choice.text, word)) {
        out.push(`${at}: text must contain "${word}" as a whole word (any case): "${choice.text}"`);
      }
      if (choice.text.length > 90) out.push(`${at}: text must be at most 90 characters`);
      if (choice.cue !== undefined) out.push(`${at}: must not have a cue`);
      const next =
        chapter === SPELLING_CHAPTERS
          ? SPELLING_END_ID
          : spellingSceneIds(prefix, chapter + 1)[chapter % 2 === 1 ? i : 0];
      if (choice.nextSceneId !== next) out.push(`${at}: nextSceneId must be "${next}"`);
    });
  }
  for (const chapter of chapters) {
    // The ten opening letters are shared between chapters 1 and 2.
    if (chapter === 1) continue;
    const words = scenes
      .filter((s) => spellingChapter(s.id) === chapter)
      .flatMap((s) => s.choices.map((c) => c.word ?? ''))
      .join('');
    const missing = newSpellingLetters(chapter).filter((l) => !words.includes(l));
    if (missing.length) out.push(`chapter ${chapter}: no word uses the new letter(s) ${missing.join(', ')}`);
  }
  return out;
}
