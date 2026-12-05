import { Platform, type TextStyle } from 'react-native';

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
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

/** Police système : SF Pro sur iOS, pile système équivalente sur le web. */
const fontFamily = Platform.select({
  web: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif',
  default: undefined,
});

const base: TextStyle = fontFamily ? { fontFamily } : {};

export const type = {
  display: { ...base, fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.8 },
  title: { ...base, fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.4 },
  headline: { ...base, fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2 },
  body: { ...base, fontSize: 16, lineHeight: 22, fontWeight: '400' },
  callout: { ...base, fontSize: 15, lineHeight: 20, fontWeight: '500' },
  caption: { ...base, fontSize: 13, lineHeight: 18, fontWeight: '400' },
  label: { ...base, fontSize: 12, lineHeight: 16, fontWeight: '600', letterSpacing: 0.2 },
  overline: {
    ...base,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/** Largeur max du contenu sur grand écran (web / iPad). */
export const contentMaxWidth = 720;
