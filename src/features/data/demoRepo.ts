/**
 * Données de démonstration en mémoire, pour le mode aperçu (développement sans Supabase) et les captures d'écran.
 * Reproduit les triggers de la base (événements, compteur de reports) et get_summary, en plus simple.
 */
import { startOfDay, zonedParts, zonedTime } from '@/lib/dates';

import type { Capture, Objective, ProposedTask, Repo, Summary, Task, TaskPatch, Workspace } from './types';
import { CaptureError } from './types';
import { noteMatches } from '../capture/search';

const TZ = 'Europe/Paris';
const DAY = 86_400_000;
const USER = 'demo-user';

type Event = { type: 'created' | 'done' | 'reopened' | 'postponed' | 'archived'; workspace: Workspace; at: Date; taskId: string };

let seq = 0;
const id = (p: string) => `${p}-${++seq}`;

function at(daysFromToday: number, hour: number, minute = 0): Date {
  const p = zonedParts(new Date(), TZ);
  return zonedTime(TZ, p.year, p.month, p.day + daysFromToday, hour, minute);
}

function isoDay(d: Date): string {
  const p = zonedParts(d, TZ);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

function makeTask(partial: Partial<Task> & Pick<Task, 'title'>): Task {
  const now = new Date().toISOString();
  return {
    id: id('t'),
    user_id: USER,
    objective_id: null,
    capture_id: null,
    workspace: 'perso',
    status: 'todo',
    priority: 'medium',
    due_date: null,
    postpone_count: 0,
    completed_at: null,
    created_at: now,
    updated_at: now,
    ...partial,
  };
}

function seed() {
  const objectives: (Omit<Objective, 'progress'>)[] = [
    {
      id: 'obj-prospects',
      user_id: USER,
      title: 'Décrocher 20 rendez-vous prospects',
      workspace: 'pro',
      progress_mode: 'tasks',
      target_value: 20,
      current_value: 0,
      unit: 'rendez-vous',
      start_date: isoDay(at(-30, 12)),
      deadline: isoDay(at(31, 12)),
      archived: false,
      created_at: at(-30, 12).toISOString(),
    },
    {
      id: 'obj-sport',
      user_id: USER,
      title: 'Courir 100 km',
      workspace: 'perso',
      progress_mode: 'manual',
      target_value: 100,
      current_value: 38,
      unit: 'km',
      start_date: isoDay(at(-20, 12)),
      deadline: isoDay(at(40, 12)),
      archived: false,
      created_at: at(-20, 12).toISOString(),
    },
  ];

  const tasks: Task[] = [
    makeTask({ title: 'Relancer le devis Martin', workspace: 'pro', priority: 'high', due_date: at(-1, 18).toISOString(), postpone_count: 1, objective_id: 'obj-prospects' }),
    makeTask({ title: 'Appeler le comptable', workspace: 'pro', due_date: at(0, 17).toISOString() }),
    makeTask({ title: 'Acheter des croquettes', workspace: 'perso', due_date: at(0, 19).toISOString() }),
    makeTask({ title: 'Préparer la soutenance de stage', workspace: 'pro', priority: 'high', due_date: at(1, 9).toISOString() }),
    makeTask({ title: "Organiser l'anniversaire de Léa", workspace: 'partage', due_date: at(3, 18).toISOString() }),
    makeTask({ title: 'Envoyer 5 messages LinkedIn', workspace: 'pro', due_date: at(2, 9).toISOString(), objective_id: 'obj-prospects' }),
    makeTask({ title: 'Payer l’URSSAF', workspace: 'pro', due_date: at(9, 18).toISOString() }),
    makeTask({ title: 'Prendre rendez-vous chez le dentiste', workspace: 'perso', priority: 'low', postpone_count: 3, due_date: at(5, 18).toISOString() }),
    makeTask({ title: 'Trier les papiers de la voiture', workspace: 'perso', priority: 'low', postpone_count: 4 }),
    makeTask({ title: 'Réviser le BTS', workspace: 'pro', priority: 'low' }),
  ];

  // Historique : ~6 semaines de tâches terminées, réparties sur la journée, pour remplir le Résumé.
  const events: Event[] = [];
  const done: Task[] = [];
  const pattern: [number, Workspace, number, boolean][] = [];
  for (let d = 1; d <= 44; d++) {
    const weekday = zonedParts(at(-d, 12), TZ).isoWeekday;
    const n = weekday >= 6 ? 1 : d % 3 === 0 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const ws: Workspace = (d + k) % 5 === 0 ? 'partage' : (d + k) % 3 === 0 ? 'perso' : 'pro';
      const hour = weekday >= 6 ? 11 : [9, 11, 15, 18][(d + k) % 4] ?? 10;
      pattern.push([d, ws, hour, (d + k) % 4 !== 0]);
    }
  }
  // Aujourd'hui : deux tâches déjà faites.
  pattern.push([0, 'pro', 9, true], [0, 'perso', 8, true]);
  for (const [d, ws, hour, onTime] of pattern) {
    const completedAt = at(-d, hour, 20);
    if (completedAt.getTime() > Date.now()) continue;
    const t = makeTask({
      title: 'Tâche terminée',
      workspace: ws,
      status: 'done',
      due_date: new Date(completedAt.getTime() + (onTime ? 3 : -30) * 3_600_000).toISOString(),
      completed_at: completedAt.toISOString(),
      objective_id: ws === 'pro' && d % 4 === 0 ? 'obj-prospects' : null,
    });
    done.push(t);
    events.push({ type: 'done', workspace: ws, at: completedAt, taskId: t.id });
  }

  const captures: Capture[] = [
    {
      id: id('c'),
      user_id: USER,
      content_text: "Appeler le comptable aujourd'hui, acheter des croquettes ce soir et payer l'URSSAF avant le 15",
      processed_at: at(-1, 8).toISOString(),
      created_at: at(-1, 8).toISOString(),
    },
    {
      id: id('c'),
      user_id: USER,
      content_text: "Idée : proposer un atelier aux alternants de l'école. Préparer la soutenance de stage pour demain matin.",
      processed_at: at(-2, 21).toISOString(),
      created_at: at(-2, 21).toISOString(),
    },
    {
      id: id('c'),
      user_id: USER,
      content_text: 'Liste des PC du bureau\nPC accueil : 100034\nPC compta : 1000045\nPortable de prêt : 1000102',
      processed_at: at(-4, 10).toISOString(),
      created_at: at(-4, 10).toISOString(),
    },
  ];

  return { objectives, tasks: [...tasks, ...done], events, captures };
}

let db = seed();

function withProgress(o: Omit<Objective, 'progress'>): Objective {
  const progress =
    o.progress_mode === 'tasks'
      ? db.tasks.filter((t) => t.objective_id === o.id && t.status === 'done').length
      : o.current_value;
  return { ...o, progress };
}

/** Découpage naïf d'une note pour la démo (le vrai travail est fait par l'IA dans parse-capture). */
function fakeParse(text: string): ProposedTask[] {
  const parts = text
    .split(/[,.;\n]| et /i)
    .map((s) => s.trim())
    .filter((s) => s.length > 3 && !/^id[ée]e\b/i.test(s));
  return parts.slice(0, 8).map((raw) => {
    const lower = raw.toLowerCase();
    let due: Date | null = null;
    if (/ce soir/.test(lower)) due = at(0, 19);
    else if (/demain/.test(lower)) due = at(1, /matin/.test(lower) ? 9 : 18);
    else if (/jeudi/.test(lower)) due = at(((4 - zonedParts(new Date(), TZ).isoWeekday + 7) % 7) || 7, /matin/.test(lower) ? 9 : 18);
    const title = raw
      .replace(/\b(ce soir|demain( matin)?|jeudi( matin)?|aujourd'hui|un jour)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    const pro = /(client|devis|comptable|urssaf|stage|école|landing|réunion|mail)/.test(lower);
    const shared = /\bavec\b/.test(lower);
    return {
      title: title.charAt(0).toUpperCase() + title.slice(1),
      workspace: shared ? 'partage' : pro ? 'pro' : 'perso',
      due_date: due ? due.toISOString() : null,
      priority: /urgent/.test(lower) ? 'high' : /un jour/.test(lower) ? 'low' : 'medium',
      objective_id: /prospect|linkedin|rendez-vous client/.test(lower) ? 'obj-prospects' : null,
    };
  });
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const demoRepo: Repo = {
  kind: 'demo',

  async timeZone() {
    return TZ;
  },

  async listOpenTasks() {
    return db.tasks.filter((t) => t.status === 'todo').map((t) => ({ ...t }));
  },

  async insertTasks(tasks, captureId) {
    const created = tasks.map((t) => makeTask({ ...t, capture_id: captureId }));
    db.tasks.push(...created);
    for (const t of created) db.events.push({ type: 'created', workspace: t.workspace, at: new Date(), taskId: t.id });
    return created;
  },

  async updateTask(taskId, patch: TaskPatch) {
    const t = db.tasks.find((x) => x.id === taskId);
    if (!t) throw new Error('Tâche introuvable');
    const old = { ...t };
    Object.assign(t, patch, { updated_at: new Date().toISOString() });
    const ev = (type: Event['type']) => db.events.push({ type, workspace: t.workspace, at: new Date(), taskId: t.id });
    if (t.status === 'done' && old.status !== 'done') {
      t.completed_at = new Date().toISOString();
      ev('done');
    } else if (old.status === 'done' && t.status === 'todo') {
      t.completed_at = null;
      ev('reopened');
    } else if (t.status === 'archived' && old.status !== 'archived') ev('archived');
    if (t.status === 'todo' && old.due_date && t.due_date && t.due_date > old.due_date) {
      t.postpone_count = old.postpone_count + 1;
      ev('postponed');
    }
    return { ...t };
  },

  async deleteTask(taskId) {
    db.tasks = db.tasks.filter((t) => t.id !== taskId);
  },

  async listObjectives() {
    return db.objectives.filter((o) => !o.archived).map(withProgress);
  },

  async createObjective(input) {
    db.objectives.push({
      id: id('obj'),
      user_id: USER,
      current_value: 0,
      start_date: isoDay(new Date()),
      archived: false,
      created_at: new Date().toISOString(),
      ...input,
    });
  },

  async updateObjective(objectiveId, patch) {
    const o = db.objectives.find((x) => x.id === objectiveId);
    if (o) Object.assign(o, patch);
  },

  async listCaptures(limit) {
    return [...db.captures].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
  },

  async searchCaptures(query) {
    return [...db.captures].filter((c) => noteMatches(c.content_text, query)).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async getCapture(id) {
    return db.captures.find((c) => c.id === id) ?? null;
  },

  async parseCapture(text) {
    await delay(1600);
    const now = new Date().toISOString();
    const capture: Capture = { id: id('c'), user_id: USER, content_text: text, processed_at: now, created_at: now };
    db.captures.push(capture);
    // Aperçu dev : « #panne » simule une IA indisponible (pour voir l'écran d'erreur et sa porte de sortie).
    if (text.includes('#panne')) {
      capture.processed_at = null;
      throw new CaptureError('llm_error', capture.id);
    }
    return { capture_id: capture.id, tasks: fakeParse(text) };
  },

  async getSummary(from, to, workspace) {
    await delay(150);
    const doneEv = db.events.filter((e) => e.type === 'done' && (!workspace || e.workspace === workspace));
    const inRange = (e: Event, a: number, b: number) => e.at.getTime() >= a && e.at.getTime() < b;
    const f = from.getTime();
    const t = to.getTime();
    const period = doneEv.filter((e) => inRange(e, f, t));

    const split: Summary['split'] = {};
    for (const e of period) split[e.workspace] = (split[e.workspace] ?? 0) + 1;

    const now = Date.now();
    const dl = db.tasks.filter(
      (x) =>
        x.due_date &&
        x.status !== 'archived' &&
        (!workspace || x.workspace === workspace) &&
        new Date(x.due_date).getTime() >= f &&
        new Date(x.due_date).getTime() < Math.min(t, now),
    );
    const kept = dl.filter((x) => x.status === 'done' && x.completed_at && x.completed_at <= (x.due_date ?? '')).length;

    const weeks = new Map<string, number>();
    for (const e of doneEv.filter((e) => inRange(e, Math.min(t, now) - 56 * DAY, t))) {
      const monday = startOfDay(e.at, TZ, -(zonedParts(e.at, TZ).isoWeekday - 1));
      const key = isoDay(new Date(monday.getTime() + 12 * 3_600_000));
      weeks.set(key, (weeks.get(key) ?? 0) + 1);
    }

    const heat = new Map<string, number>();
    for (const e of doneEv.filter((e) => inRange(e, Math.min(t, now) - 28 * DAY, t))) {
      const p = zonedParts(e.at, TZ);
      const key = `${p.isoWeekday}-${Math.floor(p.hour / 3)}`;
      heat.set(key, (heat.get(key) ?? 0) + 1);
    }

    return {
      done_count: period.length,
      done_prev_count: doneEv.filter((e) => inRange(e, f - (t - f), f)).length,
      split,
      deadlines: { kept, total: dl.length },
      weekly: [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([week, count]) => ({ week, count })),
      heatmap: [...heat.entries()].map(([k, count]) => {
        const [dow, slot] = k.split('-').map(Number);
        return { dow: dow ?? 1, slot: slot ?? 0, count };
      }),
      top_postponed: db.tasks
        .filter((x) => x.status === 'todo' && x.postpone_count >= 2 && (!workspace || x.workspace === workspace))
        .sort((a, b) => b.postpone_count - a.postpone_count)
        .slice(0, 5)
        .map(({ id: tid, title, workspace: ws, postpone_count }) => ({ id: tid, title, workspace: ws, postpone_count })),
    };
  },

  async learning() {
    await delay(120);
    const done = db.events.filter((e) => e.type === 'done');
    const doneBySpace: Partial<Record<Workspace, number>> = {};
    for (const e of done) doneBySpace[e.workspace] = (doneBySpace[e.workspace] ?? 0) + 1;
    const first = db.events.reduce((min, e) => (e.at < min ? e.at : min), new Date());
    return { since: first.toISOString(), captures: db.captures.length, done: done.length, doneBySpace };
  },
};

/** Remet les données de démo à zéro (sortie du mode aperçu). */
export function resetDemo() {
  db = seed();
}
