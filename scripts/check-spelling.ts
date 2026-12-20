#!/usr/bin/env bun
/**
 * Check part of a spelling story against its rules.
 *
 *   bun scripts/check-spelling.ts packages/shared/src/spelling/space-1.ts space-spell- 1 2
 */
import { resolve } from 'node:path';
import { spellingProblems } from '../packages/shared/src/spelling-rules';
import type { StoryScene } from '../packages/shared/src/story';

const [file, prefix, ...chapters] = process.argv.slice(2);
if (!file || !prefix || chapters.length === 0) {
  console.error('usage: bun scripts/check-spelling.ts <file> <prefix> <chapter>...');
  process.exit(2);
}
const scenes = Object.values(await import(resolve(file))).find(Array.isArray) as StoryScene[] | undefined;
const problems = spellingProblems(scenes ?? [], prefix, chapters.map(Number));
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('ok');
