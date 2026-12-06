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
};

/** Puce compacte et cliquable (choix rapide de date, espace, objectif). */
export function Chip({ label, icon, selected = false, onPress, accessibilityLabel }: ChipProps) {
  const { colors } = useTheme();
  const content = (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.text : colors.neutralSoft,
          borderColor: selected ? colors.text : 'transparent',
        },
      ]}
    >
      {icon}
      <Text variant="caption" style={{ color: selected ? colors.background : colors.textMuted, fontWeight: '500' }}>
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
