/**
 * Palette : neutres froids (zinc) + un accent indigo.
 * Les trois espaces (Pro / Perso / Partagé) ont chacun une couleur stable,
 * réutilisée partout (badges, graphiques du Résumé).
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
  accent: string;
  accentPressed: string;
  accentSoft: string;
  onAccent: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  pro: string;
  proSoft: string;
  perso: string;
  persoSoft: string;
  partage: string;
  partageSoft: string;
};

export const light: Palette = {
  background: '#F7F7F8',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  border: '#E6E6EA',
  borderStrong: '#D1D1D8',
  text: '#0E0E12',
  textMuted: '#5B5B66',
  textSubtle: '#8E8E99',
  accent: '#4F46E5',
  accentPressed: '#4338CA',
  accentSoft: '#EEF0FF',
  onAccent: '#FFFFFF',
  success: '#16A34A',
  successSoft: '#E8F7EE',
  warning: '#D97706',
  warningSoft: '#FDF3E3',
  danger: '#DC2626',
  dangerSoft: '#FDECEC',
  pro: '#2563EB',
  proSoft: '#E8EFFE',
  perso: '#0D9488',
  persoSoft: '#E3F5F3',
  partage: '#C2410C',
  partageSoft: '#FCEDE5',
};

export const dark: Palette = {
  background: '#0B0B0F',
  surface: '#141419',
  surfaceRaised: '#1B1B22',
  border: '#26262F',
  borderStrong: '#34343F',
  text: '#F4F4F6',
  textMuted: '#A1A1AD',
  textSubtle: '#6E6E7A',
  accent: '#818CF8',
  accentPressed: '#6366F1',
  accentSoft: '#1E1E3A',
  onAccent: '#0B0B0F',
  success: '#4ADE80',
  successSoft: '#12261A',
  warning: '#FBBF24',
  warningSoft: '#2A210D',
  danger: '#F87171',
  dangerSoft: '#2C1414',
  pro: '#60A5FA',
  proSoft: '#13203A',
  perso: '#2DD4BF',
  persoSoft: '#0F2826',
  partage: '#FB923C',
  partageSoft: '#2D1A0E',
};
