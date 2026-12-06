/**
 * Mots de Fokaly : des retours variés et sincères, jamais de points ni de badges.
 * On parle à ce que la personne ressent (tête pleine, dispersion, envie de reprendre la main).
 * Module pur : le tirage aléatoire est injecté pour les tests.
 */

export type Rng = () => number;

function pick<T>(list: readonly T[], rng: Rng): T {
  return list[Math.min(list.length - 1, Math.floor(rng() * list.length))] as T;
}

const DONE = [
  'Une de moins.',
  'Fait. Ta tête respire un peu.',
  'Rayée. Tu n’as plus à y penser.',
  'Bouclée.',
  'Une chose de réglée, une.',
  'C’est fait, passe à autre chose (ou à rien).',
] as const;

const DONE_OVERDUE = ['Celle-là traînait : c’est réglé.', 'Enfin réglée, celle-là.', 'Le retard est rattrapé.'] as const;

/** Message après une tâche terminée. `doneToday` inclut celle-ci. */
export function completionMessage(input: { doneToday: number; overdue: boolean; pendingCount: number }, rng: Rng = Math.random): string {
  if (input.pendingCount > 1) return `${input.pendingCount} tâches terminées`;
  if (input.doneToday === 3) return '3 tâches aujourd’hui. Belle lancée.';
  if (input.doneToday === 5) return '5 aujourd’hui. Tu as le droit de t’arrêter là.';
  if (input.doneToday === 1 && rng() < 0.5) return 'Première de la journée. Le plus dur est fait.';
  if (input.overdue) return pick(DONE_OVERDUE, rng);
  return pick(DONE, rng);
}

const CAPTURED = [
  (n: number) => `${n} tâche${n > 1 ? 's' : ''} rangée${n > 1 ? 's' : ''}. Plus besoin de t’en souvenir.`,
  (n: number) => `Noté, daté, classé : ${n} tâche${n > 1 ? 's' : ''}.`,
  (n: number) => `${n} chose${n > 1 ? 's' : ''} de moins dans ta tête.`,
  (n: number) => `C’est sorti de ta tête : ${n} tâche${n > 1 ? 's' : ''} ajoutée${n > 1 ? 's' : ''}.`,
] as const;

/** Message après avoir ajouté les tâches d'une capture. */
export function captureMessage(added: number, rng: Rng = Math.random): string {
  if (added === 0) return 'Note gardée. Rien à faire, juste à retenir.';
  return pick(CAPTURED, rng)(added);
}

/** Phrase de clôture de la journée (aucune tâche urgente restante). Stable dans la journée. */
export function dayDoneLine(doneToday: number, daySeed: number): string {
  const lines = doneToday > 0
    ? ['Le reste peut attendre demain.', 'Tu as fait ce qui comptait. Coupe.', 'Rien d’urgent ne t’attend. Profite.']
    : ['Rien d’urgent aujourd’hui. Profite-en.', 'Journée calme : rien ne presse.'];
  return lines[Math.abs(daySeed) % lines.length] as string;
}
