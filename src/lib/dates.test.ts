import assert from 'node:assert/strict';
import { test } from 'node:test';

import { dueBucket, formatDue, lastWeeks, periodRange, quickDateOptions, startOfDay, zonedTime } from './dates.ts';

const TZ = 'Europe/Paris';
// Samedi 5 décembre 2026, 15:00 à Paris.
const NOW = new Date('2026-12-05T14:00:00Z');

test('zonedTime : heure murale → UTC, hiver et été', () => {
  assert.equal(zonedTime(TZ, 2026, 12, 10, 9).toISOString(), '2026-12-10T08:00:00.000Z');
  assert.equal(zonedTime(TZ, 2026, 7, 10, 9).toISOString(), '2026-07-10T07:00:00.000Z');
  // Débordement de mois géré.
  assert.equal(zonedTime(TZ, 2026, 12, 32, 0).toISOString(), '2026-12-31T23:00:00.000Z');
});

test('startOfDay suit le fuseau', () => {
  // 23:30 UTC le 5 = 00:30 le 6 à Paris.
  assert.equal(startOfDay(new Date('2026-12-05T23:30:00Z'), TZ).toISOString(), '2026-12-05T23:00:00.000Z');
});

test('periodRange : semaine du lundi, mois, trimestre', () => {
  const w = periodRange('week', TZ, NOW);
  assert.equal(w.from.toISOString(), '2026-11-29T23:00:00.000Z');
  assert.equal(w.to.toISOString(), '2026-12-06T23:00:00.000Z');
  const m = periodRange('month', TZ, NOW);
  assert.equal(m.from.toISOString(), '2026-11-30T23:00:00.000Z');
  assert.equal(m.to.toISOString(), '2026-12-31T23:00:00.000Z');
  const q = periodRange('quarter', TZ, NOW);
  assert.equal(q.from.toISOString(), '2026-09-30T22:00:00.000Z');
  assert.equal(q.to.toISOString(), '2026-12-31T23:00:00.000Z');
});

test('dueBucket', () => {
  assert.equal(dueBucket(null, TZ, NOW), 'none');
  assert.equal(dueBucket('2026-12-05T08:00:00Z', TZ, NOW), 'overdue');
  assert.equal(dueBucket('2026-12-05T18:00:00Z', TZ, NOW), 'today');
  assert.equal(dueBucket('2026-12-06T08:00:00Z', TZ, NOW), 'tomorrow');
  assert.equal(dueBucket('2026-12-10T08:00:00Z', TZ, NOW), 'week');
  assert.equal(dueBucket('2026-12-20T08:00:00Z', TZ, NOW), 'later');
});

test('formatDue', () => {
  assert.equal(formatDue('2026-12-05T18:00:00Z', TZ, NOW), 'Auj. 19:00');
  assert.equal(formatDue('2026-12-06T08:00:00Z', TZ, NOW), 'Demain 09:00');
  assert.equal(formatDue('2026-12-10T08:00:00Z', TZ, NOW), 'Jeu. 09:00');
  assert.match(formatDue('2026-12-20T08:00:00Z', TZ, NOW), /^Dim\. 20 déc\.?$/);
});

test('quickDateOptions : garde l’heure, saute les dates passées', () => {
  const opts = quickDateOptions(TZ, '2026-12-05T08:00:00Z', NOW);
  // Aujourd'hui 09:00 est déjà passé et pas après l'échéance : écarté.
  assert.deepEqual(opts.map((o) => o.key), ['tomorrow', 'monday', 'week']);
  assert.equal(opts[0]!.date.toISOString(), '2026-12-06T08:00:00.000Z');
  assert.equal(opts[1]!.date.toISOString(), '2026-12-07T08:00:00.000Z');
});

test('quickDateOptions : modifier une date garde l’heure et autorise une date plus proche', () => {
  // Échéance jeudi 18:00 (Paris) ; « Demain » doit rester à 18:00 et ne pas être écarté.
  const opts = quickDateOptions(TZ, '2026-12-10T17:00:00Z', NOW, { onlyAfterCurrent: false });
  const tomorrow = opts.find((o) => o.key === 'tomorrow');
  assert.equal(tomorrow?.date.toISOString(), '2026-12-06T17:00:00.000Z');
});

test('lastWeeks : 8 lundis, le dernier dans la période', () => {
  const weeks = lastWeeks(new Date('2026-12-06T23:00:00Z'), TZ);
  assert.equal(weeks.length, 8);
  assert.equal(weeks[7], '2026-11-30');
  assert.equal(weeks[0], '2026-10-12');
});
