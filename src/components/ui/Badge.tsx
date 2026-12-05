import { StyleSheet, View } from 'react-native';

import { radius, space, useTheme, workspaceColor, workspaceLabels, type Workspace } from '@/theme';

import { Text } from './Text';

type Tone = 'neutral' | 'accent' | 'success' | 'danger';

export type BadgeProps =
  | { label: string; tone?: Tone; workspace?: never }
  | { workspace: Workspace; label?: string; tone?: never };

/**
 * Petite étiquette non interactive : statut, ou espace Pro / Perso / Partagé.
 * Les espaces se distinguent par la pastille (niveaux de gris) ; le texte reste lisible.
 */
export function Badge(props: BadgeProps) {
  const { colors } = useTheme();

  if (props.workspace) {
    return (
      <View style={[styles.badge, { backgroundColor: colors.neutralSoft }]}>
        <View style={[styles.dot, { backgroundColor: workspaceColor(colors, props.workspace) }]} />
        <Text variant="label" style={{ color: colors.textMuted }}>
          {props.label ?? workspaceLabels[props.workspace]}
        </Text>
      </View>
    );
  }

  const tone = props.tone ?? 'neutral';
  const { fg, bg } = {
    neutral: { fg: colors.textMuted, bg: colors.neutralSoft },
    accent: { fg: colors.accentText, bg: colors.accentSoft },
    success: { fg: colors.success, bg: colors.successSoft },
    danger: { fg: colors.danger, bg: colors.dangerSoft },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text variant="label" style={{ color: fg }}>
        {props.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xs + 2,
    paddingHorizontal: space.sm,
    paddingVertical: space.xxs + 1,
    borderRadius: radius.pill,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
