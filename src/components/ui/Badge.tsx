import { StyleSheet, View } from 'react-native';

import { radius, space, useTheme, workspaceColors, type Workspace } from '@/theme';

import { Text } from './Text';

type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

export type BadgeProps =
  | { label: string; tone?: Tone; workspace?: never }
  | { workspace: Workspace; label?: string; tone?: never };

/** Petite étiquette non interactive : statut, espace Pro / Perso / Partagé. */
export function Badge(props: BadgeProps) {
  const { colors } = useTheme();

  let fg: string;
  let bg: string;
  let label: string;
  if (props.workspace) {
    const ws = workspaceColors(colors, props.workspace);
    fg = ws.fg;
    bg = ws.bg;
    label = props.label ?? ws.label;
  } else {
    const tone = props.tone ?? 'neutral';
    const map = {
      neutral: { fg: colors.textMuted, bg: colors.background },
      accent: { fg: colors.accent, bg: colors.accentSoft },
      success: { fg: colors.success, bg: colors.successSoft },
      warning: { fg: colors.warning, bg: colors.warningSoft },
      danger: { fg: colors.danger, bg: colors.dangerSoft },
    }[tone];
    fg = map.fg;
    bg = map.bg;
    label = props.label;
  }

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {props.workspace && <View style={[styles.dot, { backgroundColor: fg }]} />}
      <Text variant="label" style={{ color: fg }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: space.xxs + 1,
    borderRadius: radius.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
