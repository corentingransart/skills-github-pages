import * as Haptics from 'expo-haptics';
import { AccessibilityInfo, Platform } from 'react-native';

/** Retour haptique léger (sélection, onglet, filtre). Sans effet sur le web. */
export function tapFeedback() {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
}

/** Retour haptique d'une réussite (tâche terminée, tâches ajoutées). */
export function successFeedback() {
  if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}

let reduceMotion = false;
void AccessibilityInfo.isReduceMotionEnabled?.()
  .then((v) => {
    reduceMotion = v;
  })
  .catch(() => undefined);
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v: boolean) => {
  reduceMotion = v;
});

/** Réglage « Réduire les animations » du système : les animations deviennent instantanées. */
export function prefersReducedMotion(): boolean {
  return reduceMotion;
}
