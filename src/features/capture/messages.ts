import type { CaptureErrorCode } from '../data/types';

/** Messages d'erreur de la capture, en langage simple. La note n'est jamais perdue. */
export const captureErrorMessages: Record<CaptureErrorCode, string> = {
  llm_not_configured: 'L’IA n’est pas encore branchée (clé manquante côté serveur). Ta note est enregistrée dans l’historique.',
  rate_limited: 'Tu as atteint la limite de 100 notes analysées en 24 h. Ta note est enregistrée.',
  network: 'Pas de connexion. Ta note reste ici : réessaie dès que tu as du réseau.',
  invalid_text: 'La note est vide ou dépasse 4 000 caractères.',
  llm_error: 'L’IA n’a pas répondu. Ta note est enregistrée, réessaie dans un instant.',
  unknown: 'Quelque chose a échoué. Ta note reste ici, réessaie dans un instant.',
};
