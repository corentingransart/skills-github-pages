/**
 * Logique pure de parse-capture (aucune dépendance Deno ni npm) :
 * prompt, schéma JSON imposé au modèle, nettoyage de la réponse.
 * Partagée par l'Edge Function (index.ts), le jeu de test (eval.ts) et les tests unitaires (core.test.ts).
 */

export type Workspace = 'pro' | 'perso' | 'partage';
export type Priority = 'low' | 'medium' | 'high';

export type ObjectiveRef = { id: string; title: string; workspace: Workspace };

export type ProposedTask = {
  title: string;
  workspace: Workspace;
  due_date: string | null;
  priority: Priority;
  objective_id: string | null;
};

export const DEFAULT_MODEL = 'claude-haiku-5-5';
export const MAX_TEXT_LENGTH = 4000;
export const MAX_TASKS = 20;
export const DAILY_CAPTURE_LIMIT = 100;

const nullable = (type: 'string') => ({ anyOf: [{ type }, { type: 'null' }] });

/** Schéma imposé au modèle (sortie structurée stricte). */
export const TASKS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['tasks'],
  properties: {
    tasks: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'workspace', 'due_date', 'priority', 'objective_id'],
        properties: {
          title: { type: 'string' },
          workspace: { type: 'string', enum: ['pro', 'perso', 'partage'] },
          due_date: nullable('string'),
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
          objective_id: nullable('string'),
        },
      },
    },
  },
} as const;

/** Décalage UTC d'un fuseau à une date donnée, au format « +01:00 ». */
export function offsetFor(timeZone: string, date: Date = new Date()): string {
  const part =
    new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
      .formatToParts(date)
      .find((p) => p.type === 'timeZoneName')?.value ?? 'GMT+00:00';
  return part === 'GMT' ? '+00:00' : part.replace('GMT', '');
}

/** « 2026-12-10 » : date civile dans le fuseau donné. */
export function isoDay(date: Date, timeZone: string): string {
  // en-CA formate en AAAA-MM-JJ.
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

function weekday(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('fr-FR', { timeZone, weekday: 'long' }).format(date);
}

/**
 * Calendrier des 8 prochains jours. Les modèles se trompent souvent en calculant « jeudi » à partir d'une date :
 * on leur donne la correspondance jour → date au lieu de la leur faire déduire.
 */
export function upcomingCalendar(now: Date, timeZone: string): string {
  const lines: string[] = [];
  for (let i = 0; i <= 7; i++) {
    const d = new Date(now.getTime() + i * 86_400_000);
    const label = i === 0 ? "aujourd'hui" : i === 1 ? 'demain' : '';
    lines.push(`- ${weekday(d, timeZone)} ${isoDay(d, timeZone)}${label ? ` (${label})` : ''}`);
  }
  return lines.join('\n');
}

export function buildSystemPrompt(opts: { now: Date; timeZone: string; objectives: ObjectiveRef[] }): string {
  const { now, timeZone, objectives } = opts;
  const nowLocal = new Intl.DateTimeFormat('fr-FR', {
    timeZone,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(now);
  const objectiveLines = objectives.length
    ? objectives.map((o) => `${o.id} — ${o.title} — ${o.workspace}`).join('\n')
    : '(aucun)';

  return `Tu transformes une note en vrac, écrite ou dictée en français, en tâches.
Date et heure actuelles de l'utilisateur : ${nowLocal} (fuseau ${timeZone}, décalage ${offsetFor(timeZone, now)}).
Calendrier des prochains jours (jour de la semaine → date) :
${upcomingCalendar(now, timeZone)}

Objectifs actifs (id — titre — espace) :
${objectiveLines}

Règles :
1. Une tâche par action distincte. Titre court, à l'infinitif, commençant par une majuscule, sans date ni heure dedans.
2. due_date : ISO 8601 avec le décalage horaire (ex. 2026-12-10T09:00:00${offsetFor(timeZone, now)}), ou null si aucune date ni moment n'est mentionné. N'invente jamais de date.
   Heures par défaut : "matin" 09:00, "midi" 12:00, "après-midi" 14:00, "soir" / "ce soir" 19:00, "avant <jour>" ou jour seul 18:00, "avant le <date>" = cette date à 18:00.
   Un jour de semaine désigne sa prochaine occurrence dans le calendrier ci-dessus (jamais aujourd'hui).
   Un jour du mois sans mois ("le 15") désigne la prochaine occurrence à venir de ce jour.
3. workspace : pro (travail, école, clients, entreprise, administratif pro, URSSAF, impôts de l'entreprise), perso (maison, santé, sport, achats, famille, loisirs), partage (tâche explicitement faite avec ou pour une autre personne nommée). En cas de doute : perso.
4. priority : high si l'échéance tombe dans les 48 h ou s'il y a un mot d'urgence ("urgent", "vite", "absolument"), low si "un jour", "quand j'ai le temps", "éventuellement", sinon medium.
5. objective_id : uniquement si la tâche fait clairement avancer un objectif de la liste (copie son id exact), sinon null.
6. Une idée, une réflexion ou une information sans action à faire n'est pas une tâche. Si la note ne contient aucune action, renvoie tasks: [].`;
}

/** Paramètres de l'appel au modèle, communs à l'Edge Function et au jeu de test. */
export function messageParams(system: string, text: string, model: string = DEFAULT_MODEL) {
  return {
    model,
    max_tokens: 4096,
    // Extraction courte : peu de réflexion suffit et garde la réponse sous 3 s.
    output_config: { effort: 'low' as const, format: { type: 'json_schema' as const, schema: TASKS_SCHEMA } },
    system,
    messages: [{ role: 'user' as const, content: text }],
  };
}

const WORKSPACES: readonly string[] = ['pro', 'perso', 'partage'];
const PRIORITIES: readonly string[] = ['low', 'medium', 'high'];
const ISO_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Valide et nettoie la sortie du modèle : la sortie structurée garantit la forme,
 * pas le sens (objectif inventé, date illisible, titre vide).
 */
export function sanitizeTasks(raw: unknown, validObjectiveIds: ReadonlySet<string>): ProposedTask[] {
  if (!isRecord(raw) || !Array.isArray(raw.tasks)) return [];
  const out: ProposedTask[] = [];
  for (const t of raw.tasks) {
    if (!isRecord(t)) continue;
    const title = typeof t.title === 'string' ? t.title.trim().replace(/\s+/g, ' ').slice(0, 200) : '';
    if (!title) continue;
    const due = typeof t.due_date === 'string' && ISO_WITH_OFFSET.test(t.due_date) && !Number.isNaN(Date.parse(t.due_date))
      ? t.due_date
      : null;
    const objectiveId = typeof t.objective_id === 'string' && validObjectiveIds.has(t.objective_id) ? t.objective_id : null;
    out.push({
      title: title.charAt(0).toUpperCase() + title.slice(1),
      workspace: (WORKSPACES.includes(String(t.workspace)) ? t.workspace : 'perso') as Workspace,
      due_date: due,
      priority: (PRIORITIES.includes(String(t.priority)) ? t.priority : 'medium') as Priority,
      objective_id: objectiveId,
    });
    if (out.length >= MAX_TASKS) break;
  }
  return out;
}

export function validateText(text: unknown): string | null {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > MAX_TEXT_LENGTH) return null;
  return trimmed;
}
