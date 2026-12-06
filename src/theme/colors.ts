/**
 * Fokaly, territoire « Point focal » (source : /mnt/project-files/logo/final/tokens/theme.ts).
 * Neutres graphite et un seul accent : l'ambre = le focus.
 * Règle : l'ambre n'apparaît qu'une fois par écran (la priorité ou l'action principale).
 * Les espaces Pro / Perso / Partagé sont en niveaux de gris pour ne pas concurrencer l'ambre.
 */
export type Palette = {
  background: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  /** Ambre graphique : points, anneaux, icônes. */
  accent: string;
  /** Ambre pour du texte (contraste AA). */
  accentText: string;
  /** Fond du bouton principal (toujours l'ambre de marque, texte graphite dessus). */
  accentFill: string;
  accentFillPressed: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  /** Pastille neutre (badges, icônes d'état vide). */
  neutralSoft: string;
  pro: string;
  perso: string;
  partage: string;
  /** Jauges d'objectif : seul dégradé de l'app (ambre sombre → ambre). */
  gaugeFrom: string;
  gaugeTo: string;
  /** Anneau de focus clavier (web). */
  focusRing: string;
  /** Bouton désactivé : fond et texte dédiés plutôt qu'une opacité globale. */
  disabledFill: string;
  disabledText: string;
};

export const brand = {
  amber: '#FFB224',
  amberDark: '#B06F00',
  graphite: '#0E0F11',
  dot: '#80858F',
  wordmark: 'fokaly',
} as const;

export const dark: Palette = {
  background: '#0E0F11',
  // Surfaces proches du fond (à la Linear) : on sépare par des bordures fines, pas par des tuiles contrastées.
  surface: '#131417',
  surfaceRaised: '#1A1C20',
  border: '#23262B',
  borderStrong: '#33363D',
  text: '#F2F2F0',
  textMuted: '#9A9FA8',
  textSubtle: '#80858F',
  accent: '#FFB224',
  accentText: '#FFB224',
  accentFill: '#FFB224',
  accentFillPressed: '#E89F14',
  accentSoft: '#2A2210',
  onAccent: '#0E0F11',
  success: '#4ADE80',
  successSoft: '#11261A',
  danger: '#FF6B5E',
  dangerSoft: '#2C1715',
  neutralSoft: '#1E2024',
  pro: '#E6E6E3',
  perso: '#9A9FA8',
  // 3,9:1 sur la surface (seuil des éléments graphiques : 3:1).
  partage: '#6E737D',
  gaugeFrom: '#6B4100',
  gaugeTo: '#FFB224',
  focusRing: '#9A9FA8',
  disabledFill: '#1A1C20',
  disabledText: '#80858F',
};

export const light: Palette = {
  background: '#F7F7F5',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  border: '#E4E4E1',
  borderStrong: '#D2D2CE',
  text: '#0E0F11',
  textMuted: '#5C616B',
  textSubtle: '#5C616B',
  accent: '#B06F00',
  accentText: '#9A5F00',
  accentFill: '#FFB224',
  accentFillPressed: '#F0A315',
  accentSoft: '#FFF4DC',
  onAccent: '#0E0F11',
  success: '#15803D',
  successSoft: '#E7F6EC',
  danger: '#C2321F',
  dangerSoft: '#FCEBE8',
  neutralSoft: '#F0F0ED',
  pro: '#0E0F11',
  perso: '#5C616B',
  partage: '#8A8F97',
  gaugeFrom: '#F3D08A',
  gaugeTo: '#B06F00',
  focusRing: '#5C616B',
  disabledFill: '#F0F0ED',
  disabledText: '#5C616B',
};
