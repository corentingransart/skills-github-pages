/**
 * Dates dans le fuseau de l'utilisateur (profiles.timezone), sans bibliothèque : Intl suffit.
 * Stockage en UTC (timestamptz), affichage et calcul des périodes dans le fuseau.
 * Module pur, testé par `npm test` (dates.test.ts).
 */

const DAY_MS = 86_400_000;

/** Fuseau IANA de l'appareil (ex. « Europe/Paris »), utilisé à la première connexion. */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris';
  } catch {
    return 'Europe/Paris';
  }
}

/** « samedi 5 décembre » dans le fuseau donné. */
export function formatLongDay(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('fr-FR', { timeZone, weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}

export type ZonedParts = { year: number; month: number; day: number; hour: number; minute: number; /** 1 = lundi … 7 = dimanche */ isoWeekday: number };

const WEEKDAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** Composantes de l'heure murale d'un instant dans un fuseau. */
export function zonedParts(date: Date, timeZone: string): ZonedParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    weekday: 'short',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '0';
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    hour: Number(get('hour')) % 24,
    minute: Number(get('minute')),
    isoWeekday: WEEKDAYS[get('weekday')] ?? 1,
  };
}

/** Instant UTC correspondant à une heure murale dans un fuseau (gère les changements d'heure). */
export function zonedTime(timeZone: string, year: number, month: number, day: number, hour = 0, minute = 0): Date {
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  let guess = wall;
  // Deux passes suffisent : la seconde corrige le cas où le décalage change entre la supposition et la cible.
  for (let i = 0; i < 2; i++) {
    const p = zonedParts(new Date(guess), timeZone);
    const asWall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    guess += wall - asWall;
  }
  return new Date(guess);
}

/** Minuit (heure murale) du jour de `date`, décalé de `addDays` jours. */
export function startOfDay(date: Date, timeZone: string, addDays = 0): Date {
  const p = zonedParts(date, timeZone);
  return zonedTime(timeZone, p.year, p.month, p.day + addDays);
}

/** Nombre de jours civils entre deux instants, dans le fuseau (b - a). */
export function dayDiff(a: Date, b: Date, timeZone: string): number {
  return Math.round((startOfDay(b, timeZone).getTime() - startOfDay(a, timeZone).getTime()) / DAY_MS);
}

export type Period = 'week' | 'month' | 'quarter';

export type PeriodRange = { from: Date; to: Date; label: string; previousLabel: string };

/** Période en cours (semaine du lundi, mois, trimestre civil) : [from, to[ dans le fuseau. */
export function periodRange(period: Period, timeZone: string, now: Date = new Date()): PeriodRange {
  const p = zonedParts(now, timeZone);
  if (period === 'week') {
    const from = zonedTime(timeZone, p.year, p.month, p.day - (p.isoWeekday - 1));
    const f = zonedParts(from, timeZone);
    return { from, to: zonedTime(timeZone, f.year, f.month, f.day + 7), label: 'Cette semaine', previousLabel: 'la semaine dernière' };
  }
  if (period === 'month') {
    return {
      from: zonedTime(timeZone, p.year, p.month, 1),
      to: zonedTime(timeZone, p.year, p.month + 1, 1),
      label: 'Ce mois-ci',
      previousLabel: 'le mois dernier',
    };
  }
  const q = Math.floor((p.month - 1) / 3) * 3 + 1;
  return {
    from: zonedTime(timeZone, p.year, q, 1),
    to: zonedTime(timeZone, p.year, q + 3, 1),
    label: 'Ce trimestre',
    previousLabel: 'le trimestre dernier',
  };
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function fmt(timeZone: string, key: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const k = `${timeZone}|${key}`;
  let f = fmtCache.get(k);
  if (!f) {
    f = new Intl.DateTimeFormat('fr-FR', { timeZone, ...options });
    fmtCache.set(k, f);
  }
  return f;
}

function time(date: Date, timeZone: string): string {
  return fmt(timeZone, 'time', { hour: '2-digit', minute: '2-digit' }).format(date);
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export type DueBucket = 'overdue' | 'today' | 'tomorrow' | 'week' | 'later' | 'none';

export const dueBucketLabels: Record<DueBucket, string> = {
  overdue: 'En retard',
  today: "Aujourd'hui",
  tomorrow: 'Demain',
  week: 'Cette semaine',
  later: 'Plus tard',
  none: 'Sans date',
};

export function dueBucket(due: string | null, timeZone: string, now: Date = new Date()): DueBucket {
  if (!due) return 'none';
  const d = new Date(due);
  if (d.getTime() < now.getTime()) return 'overdue';
  const diff = dayDiff(now, d, timeZone);
  if (diff <= 0) return 'today';
  if (diff === 1) return 'tomorrow';
  if (diff < 7) return 'week';
  return 'later';
}

/**
 * Libellé court d'une échéance : « Auj. 19:00 », « Demain 09:00 », « Jeu. 10 déc. », « Hier », « Lun. 30 nov. ».
 * Les heures « 18:00 par défaut » restent affichées : l'utilisateur voit ce que l'IA a compris.
 */
export function formatDue(due: string, timeZone: string, now: Date = new Date()): string {
  const d = new Date(due);
  const diff = dayDiff(now, d, timeZone);
  if (diff === 0) return `Auj. ${time(d, timeZone)}`;
  if (diff === 1) return `Demain ${time(d, timeZone)}`;
  if (diff === -1) return `Hier ${time(d, timeZone)}`;
  if (diff > 1 && diff < 7) {
    const wd = capitalize(fmt(timeZone, 'wd', { weekday: 'short' }).format(d));
    return `${wd} ${time(d, timeZone)}`;
  }
  const sameYear = zonedParts(d, timeZone).year === zonedParts(now, timeZone).year;
  const label = fmt(timeZone, sameYear ? 'dm' : 'dmy', sameYear
    ? { weekday: 'short', day: 'numeric', month: 'short' }
    : { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
  return capitalize(label);
}

export type DateOption = { key: string; label: string; date: Date };

/**
 * Choix rapides pour dater ou repousser une tâche. Garde l'heure de l'échéance actuelle (09:00 sinon).
 * « Repousser » ne propose que des dates après l'échéance actuelle : sinon le report ne serait pas compté.
 * `onlyAfterCurrent: false` (modifier une date) garde l'heure mais autorise une date plus proche.
 */
export function quickDateOptions(
  timeZone: string,
  current: string | null,
  now: Date = new Date(),
  { onlyAfterCurrent = true }: { onlyAfterCurrent?: boolean } = {},
): DateOption[] {
  const base = current ? new Date(current) : null;
  const hm = base ? zonedParts(base, timeZone) : { hour: 9, minute: 0 };
  const today = zonedParts(now, timeZone);
  const at = (addDays: number) => zonedTime(timeZone, today.year, today.month, today.day + addDays, hm.hour, hm.minute);
  const daysToMonday = ((8 - today.isoWeekday) % 7) || 7;
  const candidates: DateOption[] = [
    { key: 'today', label: "Aujourd'hui", date: at(0) },
    { key: 'tomorrow', label: 'Demain', date: at(1) },
    { key: 'monday', label: 'Lundi', date: at(daysToMonday) },
    { key: 'week', label: 'Dans 1 semaine', date: at(7) },
  ];
  const seen = new Set<number>();
  return candidates.filter((c) => {
    if (c.date.getTime() <= now.getTime()) return false;
    if (onlyAfterCurrent && base && c.date.getTime() <= base.getTime()) return false;
    const day = startOfDay(c.date, timeZone).getTime();
    if (seen.has(day)) return false;
    seen.add(day);
    return true;
  });
}

/** Lundis des 8 dernières semaines (format AAAA-MM-JJ), la dernière étant celle de `to - 1 ms`. */
export function lastWeeks(to: Date, timeZone: string, count = 8): string[] {
  const p = zonedParts(new Date(to.getTime() - 1), timeZone);
  const monday = zonedTime(timeZone, p.year, p.month, p.day - (p.isoWeekday - 1), 12);
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(monday.getTime() - i * 7 * DAY_MS);
    const z = zonedParts(d, timeZone);
    out.push(`${z.year}-${String(z.month).padStart(2, '0')}-${String(z.day).padStart(2, '0')}`);
  }
  return out;
}

/** « 30/11 » : axe des barres hebdomadaires (court, tient sous une barre étroite). */
export function formatWeekLabel(isoDay: string): string {
  const [, m, d] = isoDay.split('-');
  return `${Number(d)}/${m}`;
}
