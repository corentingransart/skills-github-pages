import { dueBucket, type DueBucket } from '@/lib/dates';

import type { Task } from '../data/types';

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 } as const;
const BUCKET_ORDER: DueBucket[] = ['overdue', 'today', 'tomorrow', 'week', 'later', 'none'];

/**
 * Ordre des priorités du jour (CLAUDE.md, section 10) :
 * en retard > échéance aujourd'hui > priorité > date d'échéance.
 */
export function sortByPriority(tasks: Task[], timeZone: string, now: Date = new Date()): Task[] {
  const rank = (t: Task) => {
    const b = dueBucket(t.due_date, timeZone, now);
    return b === 'overdue' ? 0 : b === 'today' ? 1 : 2;
  };
  return [...tasks].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
      (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') ||
      a.created_at.localeCompare(b.created_at),
  );
}

/** Priorités du jour : 3 à 5 tâches. Une tâche sans urgence n'y entre que pour compléter jusqu'à 3. */
export function todayPriorities(tasks: Task[], timeZone: string, now: Date = new Date()): Task[] {
  const sorted = sortByPriority(tasks, timeZone, now);
  const urgent = sorted.filter((t) => {
    const b = dueBucket(t.due_date, timeZone, now);
    return b === 'overdue' || b === 'today' || t.priority === 'high';
  });
  if (urgent.length >= 3) return urgent.slice(0, 5);
  return sorted.slice(0, 3);
}

/** Le reste des tâches, groupé par échéance, dans l'ordre En retard → Sans date. */
export function groupByDue(tasks: Task[], timeZone: string, now: Date = new Date()): { bucket: DueBucket; tasks: Task[] }[] {
  const groups = new Map<DueBucket, Task[]>();
  for (const t of sortByPriority(tasks, timeZone, now)) {
    const b = dueBucket(t.due_date, timeZone, now);
    groups.set(b, [...(groups.get(b) ?? []), t]);
  }
  return BUCKET_ORDER.filter((b) => groups.has(b)).map((bucket) => {
    const list = groups.get(bucket) ?? [];
    // Dans un groupe daté, l'ordre chronologique est plus lisible que la priorité.
    if (bucket !== 'none') list.sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''));
    return { bucket, tasks: list };
  });
}
