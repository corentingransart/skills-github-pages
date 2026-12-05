/** Fuseau IANA de l'appareil (ex. « Europe/Paris »), utilisé à la première connexion. */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris';
  } catch {
    return 'Europe/Paris';
  }
}

/** « samedi 5 décembre » dans le fuseau donné. */
export function formatLongDay(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('fr-FR', { timeZone, weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}
