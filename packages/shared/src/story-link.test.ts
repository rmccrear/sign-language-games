import { describe, expect, test } from 'bun:test';
import { GENRES } from './genres';
import { SPELLING_STORIES } from './spelling-story';
import { parseStoryLink, storyHref, type StoryLink } from './story-link';

/** Read an href back the way the app does: from its query string. */
const read = (href: string): StoryLink => {
  const params = new URLSearchParams(href.slice(href.indexOf('?') + 1));
  return parseStoryLink({
    mode: params.get('mode') ?? undefined,
    genre: params.get('genre') ?? undefined,
    story: params.get('story') ?? undefined,
  });
};

describe('parseStoryLink', () => {
  test('mode=spelling opens the spelling stories', () => {
    expect(parseStoryLink({ mode: 'spelling' })).toEqual({ mode: 'spelling', genre: null });
    expect(parseStoryLink({ mode: 'spelling', genre: 'adventure' })).toEqual({
      mode: 'spelling',
      genre: 'adventure',
    });
    expect(parseStoryLink({ mode: 'spelling', genre: 'space' })).toEqual({
      mode: 'spelling',
      genre: 'space',
    });
  });

  test('a link shared before modes existed still opens the spelling stories', () => {
    expect(parseStoryLink({ story: 'spelling' })).toEqual({ mode: 'spelling', genre: null });
    expect(parseStoryLink({ mode: undefined, story: 'spelling' })).toEqual({
      mode: 'spelling',
      genre: null,
    });
    expect(parseStoryLink({ story: 'spelling', genre: 'spooky' })).toEqual({
      mode: 'spelling',
      genre: 'spooky',
    });
    expect(parseStoryLink({ mode: undefined, story: 'spelling', genre: 'space' })).toEqual({
      mode: 'spelling',
      genre: 'space',
    });
  });

  test('a missing or other mode is letters', () => {
    expect(parseStoryLink({})).toEqual({ mode: 'letters', genre: null });
    expect(parseStoryLink({ mode: 'letters' })).toEqual({ mode: 'letters', genre: null });
    expect(parseStoryLink({ mode: 'something' })).toEqual({ mode: 'letters', genre: null });
    expect(parseStoryLink({ mode: 'letters', story: 'spelling' })).toEqual({
      mode: 'letters',
      genre: null,
    });
    expect(parseStoryLink({ story: 'letters' })).toEqual({ mode: 'letters', genre: null });
  });

  test('letters links keep their genre, but not adventure', () => {
    expect(parseStoryLink({ mode: 'letters', genre: 'fantasy' })).toEqual({
      mode: 'letters',
      genre: 'fantasy',
    });
    expect(parseStoryLink({ genre: 'mystery' })).toEqual({ mode: 'letters', genre: 'mystery' });
    expect(parseStoryLink({ mode: 'letters', genre: 'adventure' })).toEqual({
      mode: 'letters',
      genre: null,
    });
  });

  test('a genre that is not one of the mode\'s genres is dropped', () => {
    expect(parseStoryLink({ mode: 'letters', genre: 'spelling' })).toEqual({
      mode: 'letters',
      genre: null,
    });
    expect(parseStoryLink({ mode: 'spelling', genre: 'fantasy' })).toEqual({
      mode: 'spelling',
      genre: 'fantasy',
    });
    expect(parseStoryLink({ mode: 'spelling', genre: 'nope' })).toEqual({
      mode: 'spelling',
      genre: null,
    });
    expect(parseStoryLink({ mode: 'letters', genre: 42 })).toEqual({
      mode: 'letters',
      genre: null,
    });
  });
});

describe('storyHref', () => {
  test('writes the mode, and the genre when there is one', () => {
    expect(storyHref('spelling', 'space')).toBe('/story?mode=spelling&genre=space');
    expect(storyHref('spelling')).toBe('/story?mode=spelling');
    expect(storyHref('spelling', null)).toBe('/story?mode=spelling');
    expect(storyHref('letters', 'fantasy')).toBe('/story?mode=letters&genre=fantasy');
    expect(storyHref('letters')).toBe('/story?mode=letters');
  });

  test('round-trips every genre of both modes', () => {
    for (const genre of GENRES) {
      expect(read(storyHref('letters', genre.id))).toEqual({ mode: 'letters', genre: genre.id });
    }
    for (const story of SPELLING_STORIES) {
      expect(read(storyHref('spelling', story.id))).toEqual({
        mode: 'spelling',
        genre: story.id,
      });
    }
    expect(read(storyHref('letters'))).toEqual({ mode: 'letters', genre: null });
    expect(read(storyHref('spelling'))).toEqual({ mode: 'spelling', genre: null });
  });
});
