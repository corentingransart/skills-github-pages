// Tests sans appel au modèle : `npm test`.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildSystemPrompt, offsetFor, sanitizeTasks, upcomingCalendar, validateText } from './core.ts';

test('offsetFor : heure d’hiver et d’été à Paris', () => {
  assert.equal(offsetFor('Europe/Paris', new Date('2026-12-05T12:00:00Z')), '+01:00');
  assert.equal(offsetFor('Europe/Paris', new Date('2026-07-05T12:00:00Z')), '+02:00');
  assert.equal(offsetFor('UTC', new Date('2026-07-05T12:00:00Z')), '+00:00');
});

test('upcomingCalendar : samedi 5 décembre 2026 → jeudi 10', () => {
  const cal = upcomingCalendar(new Date('2026-12-05T22:00:00Z'), 'Europe/Paris');
  assert.match(cal, /samedi 2026-12-05 \(aujourd'hui\)/);
  assert.match(cal, /dimanche 2026-12-06 \(demain\)/);
  assert.match(cal, /jeudi 2026-12-10/);
});

test('upcomingCalendar : la date suit le fuseau, pas UTC', () => {
  // 23:30 UTC le 5 = 00:30 le 6 à Paris.
  const cal = upcomingCalendar(new Date('2026-12-05T23:30:00Z'), 'Europe/Paris');
  assert.match(cal, /dimanche 2026-12-06 \(aujourd'hui\)/);
});

test('buildSystemPrompt : objectifs listés ou « (aucun) »', () => {
  const now = new Date('2026-12-05T10:00:00Z');
  assert.match(buildSystemPrompt({ now, timeZone: 'Europe/Paris', objectives: [] }), /\(aucun\)/);
  const p = buildSystemPrompt({ now, timeZone: 'Europe/Paris', objectives: [{ id: 'o1', title: 'Lancement', workspace: 'pro' }] });
  assert.match(p, /o1 — Lancement — pro/);
  assert.match(p, /décalage \+01:00/);
});

test('sanitizeTasks : rejette objectif inconnu, date illisible et titre vide', () => {
  const out = sanitizeTasks(
    {
      tasks: [
        { title: '  appeler   le comptable ', workspace: 'pro', due_date: '2026-12-10T09:00:00+01:00', priority: 'medium', objective_id: null },
        { title: 'Finir la landing', workspace: 'pro', due_date: 'jeudi', priority: 'high', objective_id: 'inconnu' },
        { title: 'Lancer', workspace: 'boulot', due_date: '2026-12-10', priority: 'urgent', objective_id: 'o1' },
        { title: '   ', workspace: 'perso', due_date: null, priority: 'low', objective_id: null },
      ],
    },
    new Set(['o1']),
  );
  assert.equal(out.length, 3);
  assert.deepEqual(out[0], {
    title: 'Appeler le comptable',
    workspace: 'pro',
    due_date: '2026-12-10T09:00:00+01:00',
    priority: 'medium',
    objective_id: null,
  });
  assert.equal(out[1]!.due_date, null);
  assert.equal(out[1]!.objective_id, null);
  // Espace et priorité hors liste → valeurs par défaut ; date sans heure ni décalage → null.
  assert.equal(out[2]!.workspace, 'perso');
  assert.equal(out[2]!.priority, 'medium');
  assert.equal(out[2]!.due_date, null);
  assert.equal(out[2]!.objective_id, 'o1');
});

test('sanitizeTasks : réponse inattendue → aucune tâche', () => {
  assert.deepEqual(sanitizeTasks(null, new Set()), []);
  assert.deepEqual(sanitizeTasks({ tasks: 'non' }, new Set()), []);
});

test('validateText', () => {
  assert.equal(validateText('  bonjour '), 'bonjour');
  assert.equal(validateText(''), null);
  assert.equal(validateText(42), null);
  assert.equal(validateText('x'.repeat(4001)), null);
});
