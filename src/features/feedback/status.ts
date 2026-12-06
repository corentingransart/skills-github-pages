/**
 * États intermédiaires et erreurs, en langage humain : ce qui se passe, ce qui est sauvé, quoi faire.
 * Module pur, testé par `npm test`.
 */

/** Étape affichée pendant que l'IA structure une note. Ne décrit que ce qu'elle fait vraiment. */
export function analysisStep(elapsedMs: number): string {
  if (elapsedMs >= 8000) return 'Plus long que d’habitude. Ta note est en sécurité, ne quitte pas.';
  if (elapsedMs >= 2800) return 'Rangement en tâches…';
  if (elapsedMs >= 1200) return 'Repérage des dates et des espaces…';
  return 'Lecture de ta note…';
}

const NETWORK = /failed to fetch|network request failed|fetch failed|networkerror|load failed|timed? ?out|offline/i;
const AUTH = /jwt|token|not authenticated|unauthori[sz]ed|401|session/i;

/** Message d'erreur d'une lecture ou d'une écriture (hors capture, qui a ses propres messages). */
export function humanError(e: unknown, action: 'load' | 'save' = 'load'): string {
  const raw = e instanceof Error ? e.message : String(e ?? '');
  if (NETWORK.test(raw)) {
    return action === 'load'
      ? 'Pas de connexion. Ce que tu vois peut dater un peu : rien n’est perdu.'
      : 'Pas de connexion : rien n’a été modifié. Réessaie quand le réseau revient.';
  }
  if (AUTH.test(raw)) return 'Ta session a expiré. Reconnecte-toi depuis Réglages : tes tâches t’attendent.';
  return action === 'load'
    ? 'Fokaly n’a pas pu charger tes données. Rien n’est perdu : réessaie dans un instant.'
    : 'L’enregistrement a échoué : rien n’a été modifié. Réessaie dans un instant.';
}

/** Après un report : confirmer l'effet et dire ce qui se passe ensuite. `count` = nombre de reports après celui-ci. */
export function postponeMessage(label: string, count: number): string {
  const when = label.toLowerCase();
  if (count >= 3) return `Prévue ${when}. 3e report : elle passe dans « À trancher » pour que tu décides.`;
  return `Prévue ${when}. Elle reviendra en haut le moment venu.`;
}

/** Titre d'une tâche créée telle quelle quand l'IA ne répond pas : première ligne, coupée proprement. */
export function rawTaskTitle(note: string, max = 120): string {
  const line = note.trim().split(/\n+/)[0]!.trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}
