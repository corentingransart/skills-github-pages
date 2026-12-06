import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bestDay, bestSlot, deadlineTone, learnedFacts, recapLines, weeklyAverage } from './insights.ts';

test('bestSlot ignore la nuit et renvoie le créneau le plus chargé', () => {
  assert.equal(bestSlot([]), null);
  const r = bestSlot([
    { dow: 2, slot: 3, count: 4 },
    { dow: 5, slot: 1, count: 9 },
    { dow: 1, slot: 6, count: 2 },
  ]);
  assert.deepEqual(r, { day: 'mardi', range: '9 h – 12 h', count: 4 });
});

test('bestDay additionne les créneaux', () => {
  assert.deepEqual(bestDay([{ dow: 1, slot: 3, count: 2 }, { dow: 1, slot: 5, count: 2 }, { dow: 4, slot: 3, count: 3 }]), { day: 'lundi', count: 4 });
});

test('deadlineTone suit les seuils 80 / 50 %', () => {
  assert.equal(deadlineTone(0, 0), 'none');
  assert.equal(deadlineTone(8, 10), 'success');
  assert.equal(deadlineTone(5, 10), 'warning');
  assert.equal(deadlineTone(4, 10), 'danger');
});

test('weeklyAverage exclut la semaine en cours et les semaines vides du début', () => {
  assert.equal(weeklyAverage([0, 0, 4, 6, 99]), 5);
  assert.equal(weeklyAverage([0, 0, 3]), 0);
});

test('recapLines compare à la semaine dernière et cite les objectifs en retard', () => {
  const lines = recapLines({
    done: 12,
    donePrev: 10,
    deadlines: { kept: 9, total: 10 },
    heatmap: [{ dow: 3, slot: 3, count: 5 }],
    objectivesBehind: ['Courir 100 km'],
    objectivesTotal: 2,
    lingering: 1,
  });
  assert.match(lines[0]!, /2 de plus/);
  assert.match(lines[1]!, /90 %/);
  assert.match(lines[2]!, /mercredi, 9 h – 12 h/);
  assert.match(lines[3]!, /Courir 100 km/);
  assert.match(lines[4]!, /1 tâche traîne/);
});

test('learnedFacts ne cite que ce que les données permettent', () => {
  const empty = learnedFacts({
    since: null, captures: 0, done: 0, doneBySpace: {}, heatmap: [], weeklyCounts: [0, 0], objectives: [], allSpaces: true, timeZone: 'Europe/Paris',
  });
  assert.equal(empty.facts.length, 0);
  const r = learnedFacts({
    since: '2026-11-02T10:00:00Z',
    captures: 12,
    done: 20,
    doneBySpace: { pro: 13, perso: 7 },
    heatmap: [{ dow: 2, slot: 3, count: 6 }],
    weeklyCounts: [4, 6, 5, 2],
    objectives: [{ title: 'Prospection', unit: 'rdv', currentPerWeek: 2, neededPerWeek: 3.5 }],
    allSpaces: true,
    timeZone: 'Europe/Paris',
  });
  assert.deepEqual(r.facts.map((f) => f.label), ['Ton moment fort', 'Ton rythme habituel', 'Là où tu avances le plus', 'Ton rythme sur un objectif']);
  assert.equal(r.facts[2]!.value, 'Pro · 65 %');
  assert.equal(r.facts[3]!.value, 'Prospection : 2 rdv / sem. (il en faut 3,5)');
  assert.match(r.footer, /12 notes et 20 tâches bouclées depuis le 2 novembre/);
});
