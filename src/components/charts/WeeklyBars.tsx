import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { formatWeekLabel } from '@/lib/dates';
import { radius, space, useTheme } from '@/theme';

export type WeeklyBarsProps = { weeks: { week: string; count: number }[]; height?: number };

/** Tâches terminées par semaine (8 semaines). La semaine en cours est en ambre : c'est le point focal de l'écran. */
export function WeeklyBars({ weeks, height = 120 }: WeeklyBarsProps) {
  const { colors } = useTheme();
  const max = Math.max(1, ...weeks.map((w) => w.count));
  const last = weeks.length - 1;
  return (
    <View
      accessible
      accessibilityLabel={`Tâches terminées par semaine : ${weeks.map((w) => `${formatWeekLabel(w.week)} ${w.count}`).join(', ')}`}
    >
      <View style={[styles.plot, { height }]}>
        {weeks.map((w, i) => {
          const h = w.count === 0 ? 2 : Math.max(4, (w.count / max) * (height - 18));
          return (
            <View key={w.week} style={styles.col}>
              {w.count > 0 && (
                <Text variant="micro" style={{ color: i === last ? colors.text : colors.textSubtle }}>
                  {w.count}
                </Text>
              )}
              <View
                style={[
                  styles.bar,
                  { height: h, backgroundColor: i === last ? colors.accent : w.count === 0 ? colors.border : colors.borderStrong },
                ]}
              />
            </View>
          );
        })}
      </View>
      <View style={styles.axis}>
        {weeks.map((w, i) => (
          <Text key={w.week} variant="micro" tone="subtle" style={styles.tick} numberOfLines={1}>
            {i === last ? 'Cette sem.' : i % 2 === 1 ? '' : formatWeekLabel(w.week)}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  bar: { width: '100%', maxWidth: 36, borderRadius: radius.sm / 2 },
  axis: { flexDirection: 'row', gap: space.sm, marginTop: space.xs },
  tick: { flex: 1, textAlign: 'center' },
});
