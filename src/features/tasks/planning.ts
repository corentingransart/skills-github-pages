/**
 * Planning : semaine du lundi au dimanche, tâches d'un jour (frise), tâches sans date, créneau libre.
 * Module pur, testé par `npm test`.
 */
import { zonedParts, zonedTime } from '../../lib/dates.ts';
import type { Task } from '../data/types.ts';

export type PlanDay = { iso: string; letter: string; day: number; isToday: boolean; date: Date };

const LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;

const pad = (n: number) => String(n).padStart(2, '0');

/** Jour local (AAAA-MM-JJ) d'un instant, dans le fuseau de la personne. */
export function localDay(date: Date, timeZone: string): string {
  const p = zonedParts(date, timeZone);
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** Les 7 jours (lundi → dimanche) de la semaine en cours, décalée de `weekOffset` semaines. */
export function weekDays(now: Date, timeZone: string, weekOffset = 0): PlanDay[] {
  const p = zonedParts(now, timeZone);
  const today = localDay(now, timeZone);
  const mondayDay = p.day - (p.isoWeekday - 1) + weekOffset * 7;
  return LETTERS.map((letter, i) => {
    const date = zonedTime(timeZone, p.year, p.month, mondayDay + i, 12, 0);
    const iso = localDay(date, timeZone);
    return { iso, letter, day: zonedParts(date, timeZone).day, isToday: iso === today, date };
  });
}

/** Nombre de tâches par jour local (pour les points sous les jours). */
export function countByDay(tasks: Task[], timeZone: string): Map<string, number> {
  const m = new Map<string, number>();
  for (const t of tasks) {
    if (!t.due_date) continue;
    const k = localDay(new Date(t.due_date), timeZone);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

/** Tâches d'un jour, dans l'ordre de l'heure. */
export function tasksOfDay(tasks: Task[], iso: string, timeZone: string): Task[] {
  return tasks
    .filter((t) => t.due_date && localDay(new Date(t.due_date), timeZone) === iso)
    .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''));
}

/** Tâches sans date (la to-do en vrac), les prioritaires d'abord puis les plus anciennes. */
export function undatedTasks(tasks: Task[]): Task[] {
  const rank = { high: 0, medium: 1, low: 2 } as const;
  return tasks.filter((t) => !t.due_date).sort((a, b) => rank[a.priority] - rank[b.priority] || a.created_at.localeCompare(b.created_at));
}

export const DAY_START = 9;
export const DAY_END = 19;

/**
 * Premier créneau d'une heure libre : à partir de l'heure pleine suivante aujourd'hui (9 h – 19 h),
 * sinon le lendemain, etc. Un créneau est pris si une tâche démarre dans cette heure.
 */
export function freeSlot(tasks: Task[], now: Date, timeZone: string, maxDays = 7): Date {
  const taken = new Set(
    tasks.filter((t) => t.due_date).map((t) => {
      const p = zonedParts(new Date(t.due_date!), timeZone);
      return `${p.year}-${p.month}-${p.day}-${p.hour}`;
    }),
  );
  const p = zonedParts(now, timeZone);
  for (let d = 0; d < maxDays; d++) {
    const first = d === 0 ? Math.max(DAY_START, p.hour + 1) : DAY_START;
    for (let h = first; h < DAY_END; h++) {
      const date = zonedTime(timeZone, p.year, p.month, p.day + d, h, 0);
      const q = zonedParts(date, timeZone);
      if (!taken.has(`${q.year}-${q.month}-${q.day}-${q.hour}`)) return date;
    }
  }
  return zonedTime(timeZone, p.year, p.month, p.day + 1, DAY_START, 0);
}

/** Heure locale « 09:00 ». */
export function hourLabel(due: string, timeZone: string): string {
  const p = zonedParts(new Date(due), timeZone);
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

/** « aujourd’hui à 18:00 », « demain à 09:00 », « mardi 8 décembre à 10:00 ». */
export function slotLabel(date: Date, now: Date, timeZone: string): string {
  const iso = localDay(date, timeZone);
  const today = localDay(now, timeZone);
  const p = zonedParts(now, timeZone);
  const tomorrow = localDay(zonedTime(timeZone, p.year, p.month, p.day + 1, 12, 0), timeZone);
  const day =
    iso === today
      ? 'aujourd’hui'
      : iso === tomorrow
        ? 'demain'
        : new Intl.DateTimeFormat('fr-FR', { timeZone, weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  return `${day} à ${hourLabel(date.toISOString(), timeZone)}`;
}
