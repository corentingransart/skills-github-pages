import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { webTransition } from '@/components/ui/hover';
import { tapFeedback } from '@/lib/feedback';
import { radius, scopeColor, scopeInk, scopeSoft, space, useTheme } from '@/theme';

import { useData, type WorkspaceFilter } from './DataProvider';

const OPTIONS: readonly { value: WorkspaceFilter; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'pro', label: 'Pro' },
  { value: 'perso', label: 'Perso' },
  { value: 'partage', label: 'Partagé' },
];

/**
 * Filtre Pro / Perso / Partagé, partagé entre Aujourd'hui et Résumé (et mémorisé).
 * Pastilles colorées : chaque espace a sa couleur, et l'écran entier prend la couleur de l'espace choisi.
 * Volontairement différent du sélecteur de période (Semaine / Mois / Trimestre) pour ne pas les confondre.
 */
export function WorkspaceSwitch() {
  const { filter, setFilter } = useData();
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" accessibilityLabel="Espace affiché" style={styles.row}>
      {OPTIONS.map((o) => {
        const selected = o.value === filter;
        const tint = scopeColor(colors, o.value);
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            onPress={() => {
              if (selected) return;
              tapFeedback();
              setFilter(o.value);
            }}
            style={({ pressed }) => [
              styles.pill,
              webTransition,
              {
                backgroundColor: selected ? scopeSoft(colors, o.value) : 'transparent',
                borderColor: selected ? scopeInk(colors, o.value) : colors.border,
                opacity: pressed ? 0.7 : 1,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: tint }]} />
            <Text variant={selected ? 'calloutStrong' : 'callout'} style={{ color: selected ? scopeInk(colors, o.value) : colors.textMuted }} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
