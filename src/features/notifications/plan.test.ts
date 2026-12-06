import assert from 'node:assert/strict';
import { test } from 'node:test';

import { morningPlan } from './plan.ts';

test('morningPlan commence demain si 8:30 est passé, et cite la tâche focus le premier jour', () => {
  const now = new Date('2026-12-06T10:00:00Z'); // 11:00 à Paris
  const plan = morningPlan(now, 'Europe/Paris', 'Relancer le devis', 3);
  assert.equal(plan.length, 7);
  assert.equal(plan[0]!.date.toISOString(), '2026-12-07T07:30:00.000Z');
  assert.match(plan[0]!.title, /Relancer le devis/);
  assert.match(plan[0]!.body, /2 autres priorités/);
  assert.equal(plan[1]!.title, 'Ta journée t’attend');
});

test('morningPlan commence aujourd’hui avant 8:30', () => {
  const plan = morningPlan(new Date('2026-12-06T05:00:00Z'), 'Europe/Paris', null, 0);
  assert.equal(plan[0]!.date.toISOString(), '2026-12-06T07:30:00.000Z');
  assert.equal(plan[0]!.title, 'Ta journée t’attend');
});
