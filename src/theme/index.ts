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

/** Couleur de la pastille d'un espace (niveaux de gris, l'ambre étant réservé au focus). */
export function workspaceColor(colors: Palette, workspace: Workspace): string {
  return colors[workspace];
}
