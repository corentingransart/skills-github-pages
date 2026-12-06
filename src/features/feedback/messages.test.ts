import assert from 'node:assert/strict';
import { test } from 'node:test';

import { captureMessage, completionMessage, dayDoneLine } from './messages.ts';

test('completionMessage : paliers du jour, retard, puis variantes', () => {
  assert.match(completionMessage({ doneToday: 3, overdue: false, pendingCount: 1 }, () => 0.9), /3 tâches aujourd’hui/);
  assert.match(completionMessage({ doneToday: 2, overdue: true, pendingCount: 1 }, () => 0), /traînait/);
  assert.equal(completionMessage({ doneToday: 2, overdue: false, pendingCount: 1 }, () => 0), 'Une de moins.');
  assert.notEqual(completionMessage({ doneToday: 2, overdue: false, pendingCount: 1 }, () => 0.99), 'Une de moins.');
  assert.equal(completionMessage({ doneToday: 4, overdue: false, pendingCount: 2 }, () => 0), '2 tâches terminées');
});

test('captureMessage accorde le pluriel et varie', () => {
  assert.equal(captureMessage(1, () => 0), '1 tâche rangée. Plus besoin de t’en souvenir.');
  assert.equal(captureMessage(3, () => 0.3), 'Noté, daté, classé : 3 tâches.');
  assert.match(captureMessage(0), /Note gardée/);
});

test('dayDoneLine est stable pour un même jour', () => {
  assert.equal(dayDoneLine(2, 12), dayDoneLine(2, 12));
  assert.match(dayDoneLine(0, 0), /Rien d’urgent/);
});
