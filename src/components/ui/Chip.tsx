import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { radius, space, useTheme } from '@/theme';

import { Text } from './Text';

export type ChipProps = {
  label: string;
  icon?: ReactNode;
  selected?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Couleur de la puce (texte) et son fond doux, ex. la couleur d'un espace. */
  tint?: { color: string; soft: string };
};

/** Puce compacte et cliquable (choix rapide de date, espace, objectif). */
export function Chip({ label, icon, selected = false, onPress, accessibilityLabel, tint }: ChipProps) {
  const { colors } = useTheme();
  const content = (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.text : tint ? tint.soft : colors.neutralSoft,
          borderColor: selected ? colors.text : 'transparent',
        },
      ]}
    >
      {icon}
      <Text variant="caption" style={{ color: selected ? colors.background : tint ? tint.color : colors.textMuted, fontWeight: tint ? '600' : '500' }}>
        {label}
      </Text>
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm + 2,
    minHeight: 26,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
