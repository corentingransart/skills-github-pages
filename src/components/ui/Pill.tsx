import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { radius, space, useTheme } from '@/theme';

import { Text } from './Text';

export type PillProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
};

/** Puce sélectionnable (filtres Tout / Pro / Perso / Partagé, période du Résumé). */
export function Pill({ label, selected = false, onPress }: PillProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        {
          backgroundColor: selected ? colors.text : colors.surface,
          borderColor: selected ? colors.text : colors.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Text variant="callout" style={{ color: selected ? colors.background : colors.textMuted }}>
        {label}
      </Text>
    </Pressable>
  );
}

export type PillGroupProps<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

export function PillGroup<T extends string>({ options, value, onChange }: PillGroupProps<T>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.group}>
      {options.map((o) => (
        <Pill key={o.value} label={o.label} selected={o.value === value} onPress={() => onChange(o.value)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  group: { gap: space.sm },
});
