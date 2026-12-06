import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findDuplicate, sameTask } from './duplicates.ts';

test('sameTask repère la même action malgré les accents et les petits mots', () => {
  assert.equal(sameTask('Acheter des croquettes', 'acheter les croquettes'), true);
  assert.equal(sameTask('Appeler le comptable', 'Appeler le comptable jeudi'), true);
  assert.equal(sameTask('Réviser le BTS', 'reviser BTS'), true);
});

test('sameTask ne confond pas deux actions proches', () => {
  assert.equal(sameTask('Appeler le comptable', 'Appeler le dentiste'), false);
  assert.equal(sameTask('Payer', 'Payer l’URSSAF'), false);
});

test('findDuplicate renvoie le titre existant', () => {
  assert.equal(findDuplicate('acheter croquettes', [{ title: 'Trier les papiers' }, { title: 'Acheter des croquettes' }]), 'Acheter des croquettes');
  assert.equal(findDuplicate('Finir la landing', [{ title: 'Trier les papiers' }]), null);
});
