import { Pressable, StyleSheet, View } from 'react-native';

import { radius, space, useTheme } from '@/theme';

import { Text } from './Text';

export type SegmentedProps<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
};

/** Contrôle segmenté compact (filtre d'espace, période du Résumé), à la manière d'iOS. */
export function Segmented<T extends string>({ options, value, onChange, accessibilityLabel }: SegmentedProps<T>) {
  const { colors, scheme } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[styles.track, { backgroundColor: colors.neutralSoft }]}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => [
              styles.segment,
              selected && [
                styles.selected,
                { backgroundColor: scheme === 'dark' ? colors.borderStrong : colors.surface },
              ],
              { opacity: pressed && !selected ? 0.6 : 1 },
            ]}
          >
            <Text
              variant={selected ? 'calloutStrong' : 'callout'}
              numberOfLines={1}
              style={[styles.label, { color: selected ? colors.text : colors.textMuted }]}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: radius.md - 2, padding: 2, gap: 2 },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 32, paddingHorizontal: space.sm, borderRadius: radius.sm },
  selected: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  label: { fontSize: 14 },
});
