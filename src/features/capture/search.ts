/** Recherche dans les notes capturées (listes de codes, références…). Module pur, testé par `npm test`. */

/** Motif ILIKE « contient », avec %, _ et \ échappés (sinon « 100_34 » ou « 50% » matcheraient n'importe quoi). */
export function likePattern(query: string): string {
  return `%${query.trim().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/** Même règle côté client (aperçu hors connexion) : insensible à la casse, espaces en trop ignorés. */
export function noteMatches(text: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  return q.length > 0 && text.toLowerCase().includes(q);
}

/** Lignes de la note qui contiennent la recherche (pour montrer directement le code cherché). */
export function matchingLines(text: string, query: string, max = 3): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && l.toLowerCase().includes(q))
    .slice(0, max);
}

export const MIN_SEARCH_LENGTH = 2;
