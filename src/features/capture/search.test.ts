import assert from 'node:assert/strict';
import test from 'node:test';

import { likePattern, matchingLines, noteMatches } from './search.ts';

test('likePattern échappe les jokers SQL', () => {
  assert.equal(likePattern(' 100034 '), '%100034%');
  assert.equal(likePattern('50%_a\\b'), '%50\\%\\_a\\\\b%');
});

test('noteMatches et matchingLines retrouvent un code dans une liste', () => {
  const note = 'Liste PC\nPC salle 2 : 100034\nPC accueil : 1000045\n';
  assert.ok(noteMatches(note, 'pc ACCUEIL'));
  assert.ok(!noteMatches(note, '   '));
  assert.deepEqual(matchingLines(note, '1000045'), ['PC accueil : 1000045']);
  assert.deepEqual(matchingLines(note, 'pc', 2), ['Liste PC', 'PC salle 2 : 100034']);
});
