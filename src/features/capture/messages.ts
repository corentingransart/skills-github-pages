import type { CaptureErrorCode } from '../data/types';

/** Messages d'erreur de la capture, en langage simple. La note n'est jamais perdue. */
export const captureErrorMessages: Record<CaptureErrorCode, string> = {
  llm_not_configured: 'L’IA n’est pas disponible pour l’instant. Ta note est enregistrée : crée la tâche telle quelle, ou réessaie plus tard.',
  rate_limited: 'Limite de 100 notes analysées en 24 h atteinte. Ta note est enregistrée : crée la tâche telle quelle.',
  network: 'Pas de connexion. Ta note reste ici, même si tu fermes l’app : réessaie dès que tu as du réseau.',
  invalid_text: 'La note est vide ou dépasse 4 000 caractères.',
  llm_error: 'L’IA n’a pas répondu. Ta note est enregistrée : réessaie dans un instant, ou crée la tâche telle quelle.',
  unknown: 'L’analyse a échoué. Ta note n’est pas perdue : réessaie, ou crée la tâche telle quelle.',
};
