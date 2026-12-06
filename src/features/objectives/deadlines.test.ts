import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addMonthsClamped, deadlineOptions } from './deadlines.ts';

test('addMonthsClamped : ramène au dernier jour du mois cible', () => {
  assert.equal(addMonthsClamped(2027, 1, 31, 1), '2027-02-28');
  assert.equal(addMonthsClamped(2028, 1, 31, 1), '2028-02-29');
  assert.equal(addMonthsClamped(2026, 11, 30, 3), '2027-02-28');
  assert.equal(addMonthsClamped(2026, 12, 6, 1), '2027-01-06');
});

test('deadlineOptions ne propose pas deux fois la même date (décembre : fin du mois = fin du trimestre)', () => {
  const opts = deadlineOptions('Europe/Paris', new Date('2026-12-06T10:00:00Z'));
  const dates = opts.map((o) => o.date);
  assert.equal(new Set(dates).size, dates.length);
  assert.equal(opts.some((o) => o.key === 'quarter'), false);
});
