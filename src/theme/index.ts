import { useColorScheme } from 'react-native';

import { dark, light, type Palette } from './colors';

export { dark, light, type Palette } from './colors';
export { contentMaxWidth, radius, space, type, type TypeVariant } from './tokens';

export type Workspace = 'pro' | 'perso' | 'partage';

export function useTheme(): { colors: Palette; scheme: 'light' | 'dark' } {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  return { colors: scheme === 'dark' ? dark : light, scheme };
}

export function workspaceColors(colors: Palette, workspace: Workspace) {
  return {
    pro: { fg: colors.pro, bg: colors.proSoft, label: 'Pro' },
    perso: { fg: colors.perso, bg: colors.persoSoft, label: 'Perso' },
    partage: { fg: colors.partage, bg: colors.partageSoft, label: 'Partagé' },
  }[workspace];
}
