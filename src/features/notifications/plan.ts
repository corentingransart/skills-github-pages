/**
 * Contenu des notifications locales (module pur, testé par `npm test`).
 * - Récap du dimanche 18:00 (revue hebdo, CLAUDE.md section 10).
 * - Rappel du matin 8:30 : s'il tombe aujourd'hui, il cite la tâche focus ; sinon il reste générique
 *   (on reprogramme à chaque ouverture de l'app, avec les données du moment).
 */
import { zonedParts, zonedTime } from '../../lib/dates.ts';

export const RECAP = { weekday: 1 /* dimanche (convention iOS : 1 = dimanche) */, hour: 18, minute: 0 } as const;
export const MORNING = { hour: 8, minute: 30 } as const;
export const MORNING_DAYS = 7;

export type PlannedNotification = { date: Date; title: string; body: string; url: string };

export function recapContent(): { title: string; body: string; url: string } {
  return { title: 'Ton récap de la semaine est prêt', body: 'Ce que tu as bouclé, ce qui traîne, et ton meilleur moment. 30 secondes.', url: '/recap' };
}

/** Rappels du matin des 7 prochains jours (le premier est précis, les suivants génériques). */
export function morningPlan(now: Date, timeZone: string, focusTitle: string | null, priorities: number): PlannedNotification[] {
  const p = zonedParts(now, timeZone);
  const todayAt = zonedTime(timeZone, p.year, p.month, p.day, MORNING.hour, MORNING.minute);
  const startOffset = now.getTime() < todayAt.getTime() ? 0 : 1;
  const out: PlannedNotification[] = [];
  for (let i = 0; i < MORNING_DAYS; i++) {
    const date = zonedTime(timeZone, p.year, p.month, p.day + startOffset + i, MORNING.hour, MORNING.minute);
    // La tâche focus n'est citée que si le rappel tombe aujourd'hui : demain, elle peut ne plus être d'actualité.
    const precise = i === 0 && startOffset === 0 && focusTitle;
    out.push({
      date,
      title: precise ? `À faire en premier : ${focusTitle}` : 'Ta journée t’attend',
      body: precise
        ? priorities > 1
          ? `Et ${priorities - 1} autre${priorities > 2 ? 's' : ''} priorité${priorities > 2 ? 's' : ''} aujourd’hui.`
          : 'Une seule priorité aujourd’hui. Tu peux le faire.'
        : 'Ouvre Fokaly : ta priorité du jour est en haut.',
      url: '/',
    });
  }
  return out;
}
