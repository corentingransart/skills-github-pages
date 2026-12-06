/**
 * Lectures simples des chiffres du Résumé (cartes et récap de la semaine). Module pur, testé par `npm test`.
 */

export type HeatCell = { dow: number; slot: number; count: number };

export const DAY_NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'] as const;
const SLOT_RANGES: Record<number, string> = { 2: '6 h – 9 h', 3: '9 h – 12 h', 4: '12 h – 15 h', 5: '15 h – 18 h', 6: '18 h – 21 h', 7: '21 h – minuit' };

/** Créneau où l'on termine le plus de tâches (slots 2 à 7, de 6 h à minuit). Null sans données. */
export function bestSlot(cells: HeatCell[]): { day: string; range: string; count: number } | null {
  let best: HeatCell | null = null;
  for (const c of cells) if (c.slot >= 2 && c.slot <= 7 && c.count > 0 && (!best || c.count > best.count)) best = c;
  if (!best) return null;
  return { day: DAY_NAMES[best.dow - 1] ?? '', range: SLOT_RANGES[best.slot] ?? '', count: best.count };
}

/** Jour de la semaine le plus productif (toutes tranches confondues). */
export function bestDay(cells: HeatCell[]): { day: string; count: number } | null {
  const byDay = new Map<number, number>();
  for (const c of cells) byDay.set(c.dow, (byDay.get(c.dow) ?? 0) + c.count);
  let best: [number, number] | null = null;
  for (const e of byDay) if (e[1] > 0 && (!best || e[1] > best[1])) best = e;
  return best ? { day: DAY_NAMES[best[0] - 1] ?? '', count: best[1] } : null;
}

export type Tone = 'success' | 'warning' | 'danger' | 'none';

/** Échéances tenues : vert à partir de 80 %, orange de 50 à 79 %, rouge en dessous. */
export function deadlineTone(kept: number, total: number): Tone {
  if (total === 0) return 'none';
  const r = kept / total;
  return r >= 0.8 ? 'success' : r >= 0.5 ? 'warning' : 'danger';
}

/** Moyenne des semaines passées (hors semaine en cours), en ignorant les semaines vides du début. */
export function weeklyAverage(counts: number[]): number {
  const past = counts.slice(0, -1);
  const firstActive = past.findIndex((n) => n > 0);
  if (firstActive < 0) return 0;
  const active = past.slice(firstActive);
  return active.reduce((a, b) => a + b, 0) / active.length;
}

export type RecapInput = {
  done: number;
  donePrev: number;
  deadlines: { kept: number; total: number };
  heatmap: HeatCell[];
  objectivesBehind: string[];
  objectivesTotal: number;
  lingering: number;
};

/** Récap de la semaine en quelques phrases, sans IA (la version rédigée par l'IA est prévue plus tard). */
export function recapLines(r: RecapInput): string[] {
  const lines: string[] = [];
  const diff = r.done - r.donePrev;
  if (r.done === 0) lines.push('Aucune tâche terminée cette semaine. Une seule suffit pour relancer la machine.');
  else if (diff > 0) lines.push(`${r.done} tâches terminées, ${diff} de plus que la semaine dernière. Belle progression.`);
  else if (diff < 0) lines.push(`${r.done} tâches terminées, ${-diff} de moins que la semaine dernière.`);
  else lines.push(`${r.done} tâches terminées, autant que la semaine dernière : rythme stable.`);

  if (r.deadlines.total > 0) {
    const pct = Math.round((r.deadlines.kept / r.deadlines.total) * 100);
    lines.push(
      pct >= 80
        ? `Échéances tenues à ${pct} % : tu fais ce que tu prévois.`
        : `Échéances tenues à ${pct} % seulement : prévois moins, ou des dates plus réalistes.`,
    );
  }
  // Même lecture que la carte « Moment fort » du Résumé (créneau le plus chargé).
  const slot = bestSlot(r.heatmap);
  if (slot) lines.push(`Ton moment fort : le ${slot.day}, ${slot.range}. Garde-le pour ce qui compte le plus.`);
  if (r.objectivesTotal > 0) {
    lines.push(
      r.objectivesBehind.length === 0
        ? 'Tous tes objectifs tiennent le rythme.'
        : `En retard sur ${r.objectivesBehind.length === 1 ? 'un objectif' : `${r.objectivesBehind.length} objectifs`} : ${r.objectivesBehind.join(', ')}.`,
    );
  }
  if (r.lingering > 0) lines.push(`${r.lingering} tâche${r.lingering > 1 ? 's traînent' : ' traîne'} depuis longtemps : tranche-les dans la revue.`);
  return lines;
}
