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

/**
 * Les textes partent de ce que la personne ressent (tête pleine, dispersion, envie de reprendre la main),
 * jamais d'un manque de l'app (« tu nous manques ») ni d'une injonction à faire plus.
 */
export function recapContent(): { title: string; body: string; url: string } {
  return { title: 'Ta semaine, en 30 secondes', body: 'Ce qui est bouclé, ce qui traîne, ce que tu peux lâcher. Vide ta tête avant lundi.', url: '/recap' };
}

/** Rappels génériques : un par jour, en rotation (le même jour donne toujours le même texte). */
export const MORNING_GENERIC = [
  { title: 'Une chose à la fois', body: 'Ta tâche du moment est déjà choisie. Rien d’autre à décider.' },
  { title: 'Pas besoin de tout porter', body: 'Ta liste est triée. Commence par la première, le reste attend.' },
  { title: 'Tête pleine ce matin ?', body: 'Vide-la en une capture : Fokaly date et range pour toi.' },
  { title: 'Par quoi commencer ?', body: 'Fokaly a déjà trié. Ouvre, fais la première, c’est tout.' },
] as const;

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
    if (precise) {
      const others = priorities - 1;
      out.push({
        date,
        title: 'Une seule chose pour commencer',
        body: others > 0 ? `${focusTitle}. Le reste (${others}) peut attendre.` : `${focusTitle}. C’est la seule priorité du jour.`,
        url: '/',
      });
    } else {
      const g = MORNING_GENERIC[Math.floor(date.getTime() / 86_400_000) % MORNING_GENERIC.length]!;
      out.push({ date, title: g.title, body: g.body, url: '/' });
    }
  }
  return out;
}
