import assert from 'node:assert/strict';
import test from 'node:test';

import { dedupeNotes, likePattern, matchingLines, noteMatches } from './search.ts';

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

test('dedupeNotes garde la plus récente et compte les doublons', () => {
  const notes = [
    { id: 'a', content_text: 'Ranger son bureau', created_at: '2026-12-06T17:53:00Z' },
    { id: 'b', content_text: 'Dentiste demain 8h', created_at: '2026-12-06T16:30:00Z' },
    { id: 'c', content_text: ' ranger  son bureau ', created_at: '2026-12-06T16:26:00Z' },
  ];
  const out = dedupeNotes(notes);
  assert.deepEqual(out.map((e) => [e.capture.id, e.count]), [['a', 2], ['b', 1]]);
});
