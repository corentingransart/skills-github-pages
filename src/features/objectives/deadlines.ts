import { zonedParts, zonedTime } from '@/lib/dates';

export type DeadlineOption = { key: string; label: string; date: string | null };

function iso(d: Date, timeZone: string): string {
  const p = zonedParts(d, timeZone);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

/** Échéances proposées pour un objectif (date civile AAAA-MM-JJ, colonne `deadline`). */
export function deadlineOptions(timeZone: string, now: Date = new Date()): DeadlineOption[] {
  const p = zonedParts(now, timeZone);
  const q = Math.floor((p.month - 1) / 3) * 3 + 1;
  return [
    { key: 'month', label: 'Fin du mois', date: iso(zonedTime(timeZone, p.year, p.month + 1, 0, 12), timeZone) },
    { key: '1m', label: 'Dans 1 mois', date: iso(zonedTime(timeZone, p.year, p.month + 1, p.day, 12), timeZone) },
    { key: 'quarter', label: 'Fin du trimestre', date: iso(zonedTime(timeZone, p.year, q + 3, 0, 12), timeZone) },
    { key: '3m', label: 'Dans 3 mois', date: iso(zonedTime(timeZone, p.year, p.month + 3, p.day, 12), timeZone) },
    { key: 'none', label: 'Sans échéance', date: null },
  ];
}

export function formatDeadline(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(Date.UTC(y ?? 2000, (m ?? 1) - 1, d ?? 1)),
  );
}
