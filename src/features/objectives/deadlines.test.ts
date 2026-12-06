import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addMonthsClamped } from './deadlines.ts';

test('addMonthsClamped : ramène au dernier jour du mois cible', () => {
  assert.equal(addMonthsClamped(2027, 1, 31, 1), '2027-02-28');
  assert.equal(addMonthsClamped(2028, 1, 31, 1), '2028-02-29');
  assert.equal(addMonthsClamped(2026, 11, 30, 3), '2027-02-28');
  assert.equal(addMonthsClamped(2026, 12, 6, 1), '2027-01-06');
});
