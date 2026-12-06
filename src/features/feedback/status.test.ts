import assert from 'node:assert/strict';
import { test } from 'node:test';

import { analysisStep, humanError, postponeMessage, rawTaskTitle } from './status.ts';

test('analysisStep avance avec le temps et rassure quand ça traîne', () => {
  assert.match(analysisStep(0), /Lecture/);
  assert.match(analysisStep(1500), /dates/);
  assert.match(analysisStep(3000), /Rangement/);
  assert.match(analysisStep(9000), /en sécurité/);
});

test('humanError traduit les erreurs techniques', () => {
  assert.match(humanError(new TypeError('Failed to fetch')), /Pas de connexion/);
  assert.match(humanError(new Error('JWT expired'), 'save'), /session a expiré/);
  assert.match(humanError(new Error('duplicate key value'), 'save'), /rien n’a été modifié/);
  assert.doesNotMatch(humanError(new Error('duplicate key value')), /duplicate/);
});

test('postponeMessage annonce le passage dans À trancher', () => {
  assert.equal(postponeMessage('Demain', 1), 'Prévue demain. Elle reviendra en haut le moment venu.');
  assert.match(postponeMessage('Lundi', 3), /À trancher/);
});

test('rawTaskTitle garde la première ligne et coupe sur un mot', () => {
  assert.equal(rawTaskTitle('  Appeler Paul\nautre ligne'), 'Appeler Paul');
  const long = 'mot '.repeat(50);
  const t = rawTaskTitle(long, 20);
  assert.ok(t.length <= 21 && t.endsWith('…'));
});
