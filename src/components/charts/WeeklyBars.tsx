import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { formatWeekLabel } from '@/lib/dates';
import { radius, space, useTheme } from '@/theme';

import { withAlpha } from './Ring';

export type WeeklyBarsProps = {
  weeks: { week: string; count: number }[];
  height?: number;
  /** Semaine en cours en ambre. À couper quand l'écran a déjà son point focal ailleurs. */
  highlightLast?: boolean;
  /** Libellés compacts : seulement la première et la dernière semaine (blocs étroits). */
  sparseAxis?: boolean;
  /** Couleur de la semaine en cours (celle de l'espace ; ambre par défaut). */
  color?: string;
};

/** Tâches terminées par semaine (8 semaines). La semaine en cours est en ambre : c'est le point focal de l'écran. */
export function WeeklyBars({ weeks, height = 120, highlightLast = true, sparseAxis = false, color }: WeeklyBarsProps) {
  const { colors } = useTheme();
  const tint = color ?? colors.accent;
  const max = Math.max(1, ...weeks.map((w) => w.count));
  const last = weeks.length - 1;
  return (
    <View
      accessible
      accessibilityLabel={`Tâches terminées par semaine du lundi : ${weeks.map((w) => `${formatWeekLabel(w.week)} ${w.count}`).join(', ')}`}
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
                  { height: h, backgroundColor: i === last ? (highlightLast ? tint : colors.textMuted) : w.count === 0 ? colors.border : color ? withAlpha(tint, 0.38) : colors.borderStrong },
                ]}
              />
            </View>
          );
        })}
      </View>
      {sparseAxis ? (
        <View style={[styles.axis, styles.sparse]}>
          <Text variant="micro" tone="subtle">
            {weeks[0] ? formatWeekLabel(weeks[0].week) : ''}
          </Text>
          <Text variant="micro" tone="subtle">
            {weeks[last] ? formatWeekLabel(weeks[last].week) : ''}
          </Text>
        </View>
      ) : (
        <View style={styles.axis}>
          {weeks.map((w) => (
            <Text key={w.week} variant="micro" tone="subtle" style={styles.tick} numberOfLines={1}>
              {formatWeekLabel(w.week)}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  bar: { width: '100%', maxWidth: 36, borderRadius: radius.sm / 2 },
  axis: { flexDirection: 'row', gap: space.sm, marginTop: space.xs },
  tick: { flex: 1, textAlign: 'center' },
  sparse: { justifyContent: 'space-between' },
});
