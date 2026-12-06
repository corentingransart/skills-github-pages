// Jeu de test de parse-capture (CLAUDE.md, section 7), exécuté avec le vrai modèle.
// Date figée (lundi 7 décembre 2026, 10:00 à Paris) pour que les dates attendues soient fixes.
// Protégé par le secret EVAL_TOKEN (en-tête x-eval-token) : chaque appel coûte quelques centimes.
import Anthropic from 'npm:@anthropic-ai/sdk@1.17.0';

import { buildSystemPrompt, DEFAULT_MODEL, messageParams, sanitizeTasks, type ProposedTask } from '../parse-capture/core.ts';

type Expect = {
  /** Mot (minuscules) qui identifie la tâche dans son titre. */
  match: string;
  workspace?: ProposedTask['workspace'] | ProposedTask['workspace'][];
  /** Début attendu de due_date (« 2026-12-10T09:00 »), ou null pour « pas de date ». */
  due?: string | null;
  priority?: ProposedTask['priority'];
  objective?: string | null;
};

const NOW = new Date('2026-12-07T09:00:00Z');
const TZ = 'Europe/Paris';
const OBJECTIVES = [{ id: 'obj-lancement', title: 'Lancement de la landing', workspace: 'pro' as const }];

const CASES: { text: string; count: number; expect: Expect[] }[] = [
  {
    text: "Appeler le comptable jeudi matin, finir la landing pour l'objectif Lancement et acheter des croquettes ce soir",
    count: 3,
    expect: [
      { match: 'comptable', workspace: 'pro', due: '2026-12-10T09:00' },
      { match: 'landing', workspace: 'pro', objective: 'obj-lancement' },
      { match: 'croquettes', workspace: 'perso', due: '2026-12-07T19:00' },
    ],
  },
  { text: 'idée : app de recettes', count: 0, expect: [] },
  { text: 'réviser le BTS un jour', count: 1, expect: [{ match: 'bts', due: null, priority: 'low' }] },
  {
    text: 'rdv dentiste lundi 14h et payer URSSAF avant le 15',
    count: 2,
    expect: [
      { match: 'dentiste', workspace: 'perso', due: '2026-12-14T14:00' },
      { match: 'urssaf', workspace: 'pro', due: '2026-12-15' },
    ],
  },
  {
    text: "Préparer l'anniversaire de Léa avec Tom samedi",
    count: 1,
    expect: [{ match: 'anniversaire', workspace: 'partage', due: '2026-12-12T18:00' }],
  },
  { text: 'urgent : envoyer le devis au client Martin', count: 1, expect: [{ match: 'devis', workspace: 'pro', priority: 'high' }] },
  {
    text: 'demain midi déjeuner avec maman, et penser à résilier Netflix',
    count: 2,
    expect: [
      { match: 'déjeuner', workspace: ['perso', 'partage'], due: '2026-12-08T12:00' },
      { match: 'netflix', workspace: 'perso', due: null },
    ],
  },
  {
    text: "Faire le rapport de stage pour l'école avant vendredi",
    count: 1,
    expect: [{ match: 'rapport', workspace: 'pro', due: '2026-12-11T18:00' }],
  },
];

function check(tasks: ProposedTask[], c: (typeof CASES)[number]) {
  const errors: string[] = [];
  if (tasks.length !== c.count) errors.push(`${tasks.length} tâches au lieu de ${c.count}`);
  let fieldsOk = 0;
  let fieldsTotal = 0;
  for (const e of c.expect) {
    const t = tasks.find((x) => x.title.toLowerCase().includes(e.match));
    if (!t) {
      errors.push(`aucune tâche « ${e.match} »`);
      continue;
    }
    const fields: [string, boolean][] = [];
    if (e.workspace !== undefined) {
      const ok = Array.isArray(e.workspace) ? e.workspace.includes(t.workspace) : t.workspace === e.workspace;
      fields.push([`espace ${t.workspace}`, ok]);
    }
    if (e.due !== undefined) {
      const ok = e.due === null ? t.due_date === null : (t.due_date ?? '').startsWith(e.due);
      fields.push([`date ${t.due_date}`, ok]);
    }
    if (e.priority !== undefined) fields.push([`priorité ${t.priority}`, t.priority === e.priority]);
    if (e.objective !== undefined) fields.push([`objectif ${t.objective_id}`, t.objective_id === e.objective]);
    for (const [label, ok] of fields) {
      fieldsTotal++;
      if (ok) fieldsOk++;
      else errors.push(`« ${e.match} » : ${label}`);
    }
  }
  return { ok: errors.length === 0, errors, fieldsOk, fieldsTotal };
}

Deno.serve(async (req) => {
  const token = Deno.env.get('EVAL_TOKEN');
  if (!token || req.headers.get('x-eval-token') !== token) return new Response('forbidden', { status: 403 });
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY') ?? Deno.env.get('LLM_API_KEY');
  if (!apiKey) return Response.json({ error: 'llm_not_configured' }, { status: 503 });

  const anthropic = new Anthropic({ apiKey });
  const model = Deno.env.get('LLM_MODEL') || DEFAULT_MODEL;
  const system = buildSystemPrompt({ now: NOW, timeZone: TZ, objectives: OBJECTIVES });

  const results = await Promise.all(
    CASES.map(async (c) => {
      const started = Date.now();
      try {
        const res = await anthropic.messages.create(messageParams(system, c.text, model));
        const block = res.content.find((b) => b.type === 'text');
        const tasks = sanitizeTasks(block && block.type === 'text' ? JSON.parse(block.text) : null, new Set(OBJECTIVES.map((o) => o.id)));
        return { text: c.text, ms: Date.now() - started, ...check(tasks, c), tasks };
      } catch (e) {
        return { text: c.text, ms: Date.now() - started, ok: false, errors: [String(e)], fieldsOk: 0, fieldsTotal: 0, tasks: [] };
      }
    }),
  );

  const passed = results.filter((r) => r.ok).length;
  const fieldsOk = results.reduce((n, r) => n + r.fieldsOk, 0);
  const fieldsTotal = results.reduce((n, r) => n + r.fieldsTotal, 0);
  return Response.json({ model, passed, total: results.length, fieldsOk, fieldsTotal, results });
});
