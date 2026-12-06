import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

/**
 * Ligne « Version » des Réglages : dit si l'app tourne sur le code d'origine du build
 * ou sur une mise à jour à distance (et de quand). Sert à vérifier qu'un `eas update` est bien arrivé.
 */
export function appVersionLine(timeZone: string): string {
  if (Platform.OS === 'web' || !Updates.isEnabled) return 'Version web';
  const base = `Version ${Updates.runtimeVersion ?? '?'}`;
  if (Updates.isEmbeddedLaunch || !Updates.createdAt) return `${base} · code d’origine du build`;
  const when = new Intl.DateTimeFormat('fr-FR', { timeZone, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(Updates.createdAt);
  return `${base} · mise à jour du ${when}`;
}
