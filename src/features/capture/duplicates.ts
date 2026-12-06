/**
 * Doublons : l'IA propose parfois une tâche déjà présente (« acheter des croquettes » notée deux fois).
 * Module pur, testé par `npm test`.
 */

const STOP = new Set(['le', 'la', 'les', 'l', 'un', 'une', 'des', 'de', 'du', 'd', 'a', 'au', 'aux', 'et', 'pour', 'avec', 'chez', 'en', 'ce', 'cette', 'mon', 'ma', 'mes']);

export function tokens(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 1 && !STOP.has(w)),
  );
}

/** Vrai si deux titres désignent sans doute la même action (mots significatifs presque identiques). */
export function sameTask(a: string, b: string): boolean {
  const ta = tokens(a);
  const tb = tokens(b);
  if (ta.size === 0 || tb.size === 0) return false;
  let common = 0;
  for (const w of ta) if (tb.has(w)) common++;
  const smaller = Math.min(ta.size, tb.size);
  // Tous les mots du titre le plus court se retrouvent dans l'autre, ou 80 % des mots en commun.
  return common === smaller ? smaller >= 2 || ta.size === tb.size : common / Math.max(ta.size, tb.size) >= 0.8;
}

/** Titre de la tâche existante qui ressemble à la proposition, ou null. */
export function findDuplicate(title: string, existing: { title: string }[]): string | null {
  return existing.find((t) => sameTask(title, t.title))?.title ?? null;
}
