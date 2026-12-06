import assert from 'node:assert/strict';
import { test } from 'node:test';

import { computePace } from './pace.ts';

const base = { target_value: 20, start_date: '2026-12-01', deadline: '2026-12-31' };

test('à mi-parcours avec 10/20 : dans les temps', () => {
  const p = computePace({ ...base, progress: 10 }, '2026-12-16');
  assert.equal(p.status, 'on_track');
  assert.equal(p.expected, 0.5);
  assert.equal(p.daysLeft, 15);
});

test('écart de plus de 5 points : en avance / en retard', () => {
  assert.equal(computePace({ ...base, progress: 14 }, '2026-12-16').status, 'ahead');
  assert.equal(computePace({ ...base, progress: 6 }, '2026-12-16').status, 'behind');
});

test('besoin par semaine', () => {
  const p = computePace({ ...base, progress: 6 }, '2026-12-17');
  // 14 restants en 14 jours = 7 par semaine.
  assert.equal(p.neededPerWeek, 7);
});

test('objectif atteint, ou sans échéance', () => {
  assert.equal(computePace({ ...base, progress: 25 }, '2026-12-16').status, 'done');
  assert.equal(computePace({ ...base, deadline: null, progress: 3 }, '2026-12-16').status, 'no_deadline');
});

test('échéance dépassée : besoin borné, pas de division par zéro', () => {
  const p = computePace({ ...base, progress: 10 }, '2027-01-05');
  assert.equal(p.status, 'behind');
  assert.ok(Number.isFinite(p.neededPerWeek));
});
