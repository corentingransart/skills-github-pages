import { zonedParts, zonedTime } from '../../lib/dates.ts';

export type DeadlineOption = { key: string; label: string; date: string | null };

function iso(d: Date, timeZone: string): string {
  const p = zonedParts(d, timeZone);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

/** Même jour N mois plus tard, ramené au dernier jour du mois s'il n'existe pas (31 janvier + 1 mois = 28 février). */
export function addMonthsClamped(year: number, month: number, day: number, months: number): string {
  const lastDay = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate();
  const d = new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay)));
  return d.toISOString().slice(0, 10);
}

/** Échéances proposées pour un objectif (date civile AAAA-MM-JJ, colonne `deadline`). */
export function deadlineOptions(timeZone: string, now: Date = new Date()): DeadlineOption[] {
  const p = zonedParts(now, timeZone);
  const q = Math.floor((p.month - 1) / 3) * 3 + 1;
  const options: DeadlineOption[] = [
    { key: 'month', label: 'Fin du mois', date: iso(zonedTime(timeZone, p.year, p.month + 1, 0, 12), timeZone) },
    { key: '1m', label: 'Dans 1 mois', date: addMonthsClamped(p.year, p.month, p.day, 1) },
    { key: 'quarter', label: 'Fin du trimestre', date: iso(zonedTime(timeZone, p.year, q + 3, 0, 12), timeZone) },
    { key: '3m', label: 'Dans 3 mois', date: addMonthsClamped(p.year, p.month, p.day, 3) },
    { key: 'none', label: 'Sans échéance', date: null },
  ];
  // En dernier mois du trimestre, « Fin du trimestre » = « Fin du mois » : un seul choix, sinon deux puces s'allument.
  return options.filter((o, i) => options.findIndex((x) => x.date === o.date) === i);
}

export function formatDeadline(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(Date.UTC(y ?? 2000, (m ?? 1) - 1, d ?? 1)),
  );
}
