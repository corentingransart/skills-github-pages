import { useColorScheme } from 'react-native';

import { dark, light, type Palette } from './colors';

export { brand, dark, light, type Palette } from './colors';
export { contentMaxWidth, fonts, motion, radius, space, type, type TypeVariant } from './tokens';

export type Workspace = 'pro' | 'perso' | 'partage';

export function useTheme(): { colors: Palette; scheme: 'light' | 'dark' } {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { colors: scheme === 'dark' ? dark : light, scheme };
}

export const workspaceLabels: Record<Workspace, string> = { pro: 'Pro', perso: 'Perso', partage: 'Partagé' };

/** Couleur sémantique d'un espace (pastilles, chiffres, graphiques). */
export function workspaceColor(colors: Palette, workspace: Workspace): string {
  return colors[workspace];
}

/** Fond teinté d'un espace. */
export function workspaceSoft(colors: Palette, workspace: Workspace): string {
  return colors[`${workspace}Soft`];
}

/** Couleur d'une vue : l'espace filtré, ou l'ambre de la marque pour « Tout ». */
export function scopeColor(colors: Palette, scope: Workspace | 'all'): string {
  return scope === 'all' ? colors.accent : colors[scope];
}

export function scopeSoft(colors: Palette, scope: Workspace | 'all'): string {
  return scope === 'all' ? colors.accentSoft : colors[`${scope}Soft`];
}
