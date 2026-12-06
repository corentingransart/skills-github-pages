/**
 * Rythme d'un objectif (CLAUDE.md, section 9) : est-on en avance ou en retard par rapport à une progression linéaire ?
 * Module pur, testé par `npm test`.
 */

export type PaceStatus = 'ahead' | 'on_track' | 'behind' | 'done' | 'no_deadline';

export type PaceInput = {
  target_value: number;
  progress: number;
  start_date: string; // AAAA-MM-JJ
  deadline: string | null; // AAAA-MM-JJ
};

export type Pace = {
  /** Progression réalisée, 0 à 1. */
  ratio: number;
  /** Progression attendue aujourd'hui, 0 à 1 (null sans échéance). */
  expected: number | null;
  status: PaceStatus;
  /** Ce qu'il reste à faire par semaine pour tenir l'échéance. */
  neededPerWeek: number | null;
  /** Rythme actuel, par semaine. */
  currentPerWeek: number;
  daysLeft: number | null;
};

const DAY_MS = 86_400_000;

function dayNumber(isoDay: string): number {
  const [y, m, d] = isoDay.split('-').map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) / DAY_MS;
}

export const paceLabels: Record<PaceStatus, string> = {
  ahead: 'En avance',
  on_track: 'Dans les temps',
  behind: 'En retard',
  done: 'Atteint',
  no_deadline: 'Sans échéance',
};

/** `today` : date civile du jour dans le fuseau de l'utilisateur (AAAA-MM-JJ). */
export function computePace(o: PaceInput, today: string): Pace {
  const ratio = o.target_value > 0 ? Math.min(o.progress / o.target_value, 1) : 0;
  const elapsedDays = Math.max(dayNumber(today) - dayNumber(o.start_date), 0);
  const currentPerWeek = o.progress / Math.max(elapsedDays / 7, 1);

  if (ratio >= 1) {
    return { ratio: 1, expected: null, status: 'done', neededPerWeek: 0, currentPerWeek, daysLeft: null };
  }
  if (!o.deadline) {
    return { ratio, expected: null, status: 'no_deadline', neededPerWeek: null, currentPerWeek, daysLeft: null };
  }

  const totalDays = Math.max(dayNumber(o.deadline) - dayNumber(o.start_date), 1);
  const daysLeft = dayNumber(o.deadline) - dayNumber(today);
  const expected = Math.min(Math.max(elapsedDays / totalDays, 0), 1);
  const remaining = Math.max(o.target_value - o.progress, 0);
  const neededPerWeek = remaining / Math.max(daysLeft / 7, 1 / 7);
  const gap = (ratio - expected) * 100;
  const status: PaceStatus = gap > 5 ? 'ahead' : gap < -5 ? 'behind' : 'on_track';

  return { ratio, expected, status, neededPerWeek, currentPerWeek, daysLeft };
}

/** « 1,5 » / « 2 » : nombres courts en français. */
export function formatAmount(n: number): string {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: n < 10 ? 1 : 0 }).format(n);
}
