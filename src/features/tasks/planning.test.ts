import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Task } from '../data/types.ts';
import { countByDay, freeSlot, hourLabel, slotLabel, tasksOfDay, undatedTasks, weekDays } from './planning.ts';

const TZ = 'Europe/Paris';
const t = (id: string, due: string | null, extra: Partial<Task> = {}): Task =>
  ({ id, title: id, due_date: due, priority: 'medium', created_at: '2026-12-01T10:00:00Z', workspace: 'perso', status: 'todo', postpone_count: 0, ...extra }) as Task;

test('weekDays : lundi → dimanche, aujourd’hui repéré', () => {
  const days = weekDays(new Date('2026-12-06T10:00:00Z'), TZ); // dimanche
  assert.deepEqual(days.map((d) => d.letter).join(''), 'LMMJVSD');
  assert.equal(days[0]!.iso, '2026-11-30');
  assert.equal(days[6]!.iso, '2026-12-06');
  assert.ok(days[6]!.isToday);
  assert.equal(weekDays(new Date('2026-12-06T10:00:00Z'), TZ, 1)[0]!.iso, '2026-12-07');
});

test('jours, ordre horaire et tâches sans date', () => {
  const tasks = [t('b', '2026-12-07T14:00:00Z'), t('a', '2026-12-07T08:00:00Z'), t('c', null, { priority: 'high' }), t('d', null)];
  assert.equal(countByDay(tasks, TZ).get('2026-12-07'), 2);
  assert.deepEqual(tasksOfDay(tasks, '2026-12-07', TZ).map((x) => x.id), ['a', 'b']);
  assert.deepEqual(undatedTasks(tasks).map((x) => x.id), ['c', 'd']);
  assert.equal(hourLabel('2026-12-07T08:00:00Z', TZ), '09:00');
});

test('freeSlot saute les heures prises et passe au lendemain le soir', () => {
  const now = new Date('2026-12-07T09:20:00Z'); // 10:20 à Paris
  const busy = [t('x', '2026-12-07T10:00:00Z')]; // 11:00 prise
  assert.equal(freeSlot(busy, now, TZ).toISOString(), '2026-12-07T11:00:00.000Z'); // 12:00
  const evening = new Date('2026-12-07T18:30:00Z'); // 19:30
  assert.equal(freeSlot([], evening, TZ).toISOString(), '2026-12-08T08:00:00.000Z'); // demain 9:00
});

test('slotLabel : aujourd’hui, demain, puis le jour en toutes lettres', () => {
  const now = new Date('2026-12-07T10:20:00+01:00');
  assert.equal(slotLabel(new Date('2026-12-07T17:00:00+01:00'), now, TZ), 'aujourd’hui à 17:00');
  assert.equal(slotLabel(new Date('2026-12-08T09:00:00+01:00'), now, TZ), 'demain à 09:00');
  assert.equal(slotLabel(new Date('2026-12-10T09:00:00+01:00'), now, TZ), 'jeudi 10 décembre à 09:00');
});
