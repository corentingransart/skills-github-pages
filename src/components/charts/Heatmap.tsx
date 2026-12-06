import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { radius, useTheme } from '@/theme';

const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
// Tranches de 3 h, de 6 h à minuit (slots 2 à 7, CLAUDE.md section 6).
const SLOTS = [2, 3, 4, 5, 6, 7];
const SLOT_LABELS: Record<number, string> = { 2: '6 h', 3: '9 h', 4: '12 h', 5: '15 h', 6: '18 h', 7: '21 h' };

/** Quand tu termines tes tâches : jour × créneau de 3 h, sur 4 semaines. */
export function Heatmap({ cells, color }: { cells: { dow: number; slot: number; count: number }[]; color?: string }) {
  const { colors } = useTheme();
  const tint = color ?? colors.text;
  const map = new Map(cells.map((c) => [`${c.dow}-${c.slot}`, c.count]));
  const max = Math.max(1, ...cells.filter((c) => SLOTS.includes(c.slot)).map((c) => c.count));
  let best = { dow: 0, slot: 0, count: 0 };
  for (const c of cells) if (SLOTS.includes(c.slot) && c.count > best.count) best = c;

  return (
    <View style={styles.wrap} accessible accessibilityLabel={best.count ? `Créneau le plus productif : ${DAYS[best.dow - 1]} ${SLOT_LABELS[best.slot]}` : 'Pas encore de données'}>
      <View style={styles.row}>
        <View style={styles.axis} />
        {DAYS.map((d, i) => (
          <Text key={i} variant="micro" tone="subtle" style={styles.head}>
            {d}
          </Text>
        ))}
      </View>
      {SLOTS.map((s) => (
        <View key={s} style={styles.row}>
          <Text variant="micro" tone="subtle" style={styles.axis}>
            {SLOT_LABELS[s]}
          </Text>
          {DAYS.map((_, i) => {
            const n = map.get(`${i + 1}-${s}`) ?? 0;
            return (
              <View
                key={i}
                style={[
                  styles.cell,
                  { backgroundColor: n === 0 ? colors.neutralSoft : tint, opacity: n === 0 ? 1 : 0.25 + 0.75 * (n / max) },
                ]}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  axis: { width: 32 },
  head: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, height: 22, borderRadius: radius.sm / 2 },
});
