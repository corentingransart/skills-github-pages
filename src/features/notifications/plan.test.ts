import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MORNING_GENERIC, morningPlan, recapContent } from './plan.ts';

test('morningPlan après 8:30 : commence demain, sans citer une tâche qui peut ne plus être d’actualité', () => {
  const now = new Date('2026-12-06T10:00:00Z'); // 11:00 à Paris
  const plan = morningPlan(now, 'Europe/Paris', 'Relancer le devis', 3);
  assert.equal(plan.length, 7);
  assert.equal(plan[0]!.date.toISOString(), '2026-12-07T07:30:00.000Z');
  assert.doesNotMatch(plan[0]!.title + plan[0]!.body, /Relancer le devis/);
  // Les rappels génériques tournent : pas le même texte deux jours de suite.
  assert.notEqual(plan[0]!.title, plan[1]!.title);
  assert.ok(plan.every((n) => MORNING_GENERIC.some((g) => g.title === n.title)));
});

test('morningPlan avant 8:30 : commence aujourd’hui et cite la tâche focus', () => {
  const plan = morningPlan(new Date('2026-12-06T05:00:00Z'), 'Europe/Paris', 'Relancer le devis', 3);
  assert.equal(plan[0]!.date.toISOString(), '2026-12-06T07:30:00.000Z');
  assert.equal(plan[0]!.title, 'Une seule chose pour commencer');
  assert.equal(plan[0]!.body, 'Relancer le devis. Le reste (2) peut attendre.');
  assert.doesNotMatch(plan[1]!.body, /Relancer le devis/);
});

test('aucun texte culpabilisant ou centré sur l’app', () => {
  const all = [recapContent(), ...MORNING_GENERIC].map((n) => `${n.title} ${n.body}`).join(' ');
  assert.doesNotMatch(all, /manque|reviens|n’oublie pas|dépêche/i);
});
