import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { radius, space, useTheme, workspaceColor, workspaceLabels, type Workspace } from '@/theme';

const ORDER: Workspace[] = ['pro', 'perso', 'partage'];

/** Répartition Pro / Perso / Partagé des tâches terminées. */
export function SplitBar({ split }: { split: Partial<Record<Workspace, number>> }) {
  const { colors } = useTheme();
  const total = ORDER.reduce((n, w) => n + (split[w] ?? 0), 0);
  if (total === 0) {
    return (
      <Text variant="callout" tone="subtle">
        Aucune tâche terminée sur la période.
      </Text>
    );
  }
  return (
    <View style={styles.wrap}>
      <View style={[styles.bar, { backgroundColor: colors.neutralSoft }]}>
        {ORDER.map((w) =>
          split[w] ? (
            <View key={w} style={{ flex: split[w], backgroundColor: workspaceColor(colors, w) }} />
          ) : null,
        )}
      </View>
      <View style={styles.legend}>
        {ORDER.map((w) => {
          const n = split[w] ?? 0;
          return (
            <View key={w} style={styles.item}>
              <View style={[styles.dot, { backgroundColor: workspaceColor(colors, w) }]} />
              <Text variant="callout" tone="muted">
                {workspaceLabels[w]}
              </Text>
              <Text variant="calloutStrong" style={styles.num}>
                {Math.round((n / total) * 100)} %
              </Text>
              <Text variant="caption" tone="subtle" style={styles.num}>
                {n}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  bar: { flexDirection: 'row', height: 12, borderRadius: radius.pill, overflow: 'hidden', gap: 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.xl, rowGap: space.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  num: { fontVariant: ['tabular-nums'] },
});
