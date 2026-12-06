import type { TextStyle } from 'react-native';

/** Échelle d'espacement en base 4. */
export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

/**
 * Typo Inter (chargée par expo-font dans app/_layout.tsx), échelle des tokens Fokaly. Une famille par graisse :
 * iOS ne synthétise pas les graisses d'une police personnalisée à partir de fontWeight.
 */
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
} as const;

export const type = {
  display: { fontFamily: fonts.semibold, fontSize: 30, lineHeight: 36, letterSpacing: -0.9 },
  title: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 34, letterSpacing: -1 },
  headline: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.3 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 24, letterSpacing: -0.2 },
  callout: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  calloutStrong: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.4, textTransform: 'uppercase' },
  /** Petite légende de graphique, chiffres alignés. */
  micro: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14, fontVariant: ['tabular-nums'] },
  number: { fontFamily: fonts.semibold, fontSize: 40, lineHeight: 44, letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  // Échelle « bureau » (grand écran) : plus dense, à la Linear.
  /** Titre de page sur ordinateur. */
  pageTitle: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 30, letterSpacing: -0.7 },
  /** Titre de bloc (« Priorités du jour »). */
  blockTitle: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, letterSpacing: -0.1 },
  /** Ligne de liste dense. */
  row: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, letterSpacing: -0.1 },
  /** Détail d'une ligne dense (espace, échéance…). */
  rowMeta: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, fontVariant: ['tabular-nums'] },
  /** Chiffre clé d'une carte. */
  stat: { fontFamily: fonts.semibold, fontSize: 26, lineHeight: 30, letterSpacing: -0.9, fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/** Durées d'animation (web : transitions CSS ; natif : Animated). */
export const motion = { fast: 120, base: 180 } as const;

/** Largeur max du contenu sur grand écran (web / iPad). */
export const contentMaxWidth = 680;
