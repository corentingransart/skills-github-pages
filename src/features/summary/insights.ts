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
  /** Fait varier les tournures d'une semaine à l'autre (ex. numéro de semaine). */
  seed?: number;
};

/** Récap de la semaine en quelques phrases, sans IA (la version rédigée par l'IA est prévue plus tard). */
function vary(seed: number, options: string[]): string {
  return options[Math.abs(seed) % options.length] as string;
}

export function recapLines(r: RecapInput): string[] {
  const lines: string[] = [];
  const diff = r.done - r.donePrev;
  const s = r.seed ?? 0;
  const t = (n: number) => `${n} tâche${n > 1 ? 's' : ''}`;
  if (r.done === 0) lines.push(vary(s, ['Semaine sans tâche cochée. Ça arrive : une seule suffit pour reprendre la main.', 'Rien de coché cette semaine. Choisis une seule chose pour lundi, pas dix.']));
  else if (diff > 0) lines.push(vary(s, [`${t(r.done)} bouclée${r.done > 1 ? 's' : ''}, ${diff} de plus que la semaine dernière. Ta tête s’allège.`, `${t(r.done)} sortie${r.done > 1 ? 's' : ''} de ta tête, ${diff} de plus que la semaine d’avant.`]));
  else if (diff < 0) lines.push(vary(s, [`${t(r.done)} bouclée${r.done > 1 ? 's' : ''}, ${-diff} de moins que la semaine dernière. Semaine chargée ailleurs ?`, `${t(r.done)} terminée${r.done > 1 ? 's' : ''}, ${-diff} de moins qu’avant. Moins, mais c’est fait.`]));
  else lines.push(vary(s, [`${t(r.done)} terminée${r.done > 1 ? 's' : ''}, comme la semaine dernière : rythme stable.`, `${t(r.done)} bouclée${r.done > 1 ? 's' : ''}, pile ton rythme habituel.`]));

  if (r.deadlines.total > 0) {
    const pct = Math.round((r.deadlines.kept / r.deadlines.total) * 100);
    lines.push(
      pct >= 80
        ? `Échéances tenues à ${pct} % : tu fais ce que tu prévois.`
        : `Échéances tenues à ${pct} % : prévois moins, et tu tiendras ce que tu promets.`,
    );
  }
  // Même lecture que la carte « Moment fort » du Résumé (créneau le plus chargé).
  const slot = bestSlot(r.heatmap);
  if (slot) lines.push(`Ton moment fort : le ${slot.day}, ${slot.range}. Garde-le pour ce qui compte, sans interruption.`);
  if (r.objectivesTotal > 0) {
    lines.push(
      r.objectivesBehind.length === 0
        ? 'Tous tes objectifs tiennent le rythme.'
        : `En retard sur ${r.objectivesBehind.length === 1 ? 'un objectif' : `${r.objectivesBehind.length} objectifs`} : ${r.objectivesBehind.join(', ')}.`,
    );
  }
  if (r.lingering > 0)
    lines.push(`${r.lingering} tâche${r.lingering > 1 ? 's traînent' : ' traîne'} depuis longtemps. Les faire, les dater ou les lâcher : décide une fois, ta tête sera plus légère.`);
  return lines;
}

export type LearnInput = {
  since: string | null;
  captures: number;
  done: number;
  doneBySpace: Partial<Record<'pro' | 'perso' | 'partage', number>>;
  heatmap: HeatCell[];
  weeklyCounts: number[];
  objectives: { title: string; unit: string; currentPerWeek: number; neededPerWeek: number | null }[];
  /** Vue « Tout » : on peut dire quel espace domine. */
  allSpaces: boolean;
  timeZone: string;
};

const SPACE_LABELS = { pro: 'Pro', perso: 'Perso', partage: 'Partagé' } as const;
const fmt = (n: number) => (Math.round(n * 10) / 10).toLocaleString('fr-FR');

/**
 * « Ce que Fokaly a appris sur toi » : des faits tirés de l'historique, qui s'affinent avec le temps.
 * Rien d'inventé : un fait n'apparaît que si les données le permettent.
 */
export function learnedFacts(r: LearnInput): { facts: { label: string; value: string }[]; footer: string } {
  const facts: { label: string; value: string }[] = [];
  const slot = bestSlot(r.heatmap);
  if (slot) facts.push({ label: 'Ton moment fort', value: `le ${slot.day}, ${slot.range}` });
  const avg = weeklyAverage(r.weeklyCounts);
  if (avg > 0) facts.push({ label: 'Ton rythme habituel', value: `≈ ${fmt(avg)} tâche${avg >= 2 ? 's' : ''} par semaine` });
  if (r.allSpaces && r.done > 0) {
    const [ws, n] = (Object.entries(r.doneBySpace) as ['pro' | 'perso' | 'partage', number][]).sort((a, b) => b[1] - a[1])[0] ?? ['perso', 0];
    if (n > 0) facts.push({ label: 'Là où tu avances le plus', value: `${SPACE_LABELS[ws]} · ${Math.round((n / r.done) * 100)} %` });
  }
  // Un objectif : celui qui décroche en priorité (c'est là que l'info sert), sinon le premier daté.
  const tracked = r.objectives.filter((x) => x.neededPerWeek !== null && x.neededPerWeek > 0);
  const o = tracked.find((x) => x.currentPerWeek < x.neededPerWeek!) ?? tracked[0];
  if (o) {
    const need = o.neededPerWeek!;
    facts.push({
      label: 'Ton rythme sur un objectif',
      value: `${o.title} : ${fmt(o.currentPerWeek)} ${o.unit} / sem. ${o.currentPerWeek >= need ? `(${fmt(need)} suffisent)` : `(il en faut ${fmt(need)})`}`,
    });
  }
  const since = r.since
    ? new Intl.DateTimeFormat('fr-FR', { timeZone: r.timeZone, day: 'numeric', month: 'long' }).format(new Date(r.since))
    : null;
  const footer = `Appris de ${r.captures} note${r.captures > 1 ? 's' : ''} et ${r.done} tâche${r.done > 1 ? 's' : ''} bouclée${r.done > 1 ? 's' : ''}${since ? ` depuis le ${since}` : ''}. Plus tu notes, plus c’est précis.`;
  return { facts, footer };
}
