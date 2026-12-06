import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { PaceBar } from '@/components/charts';
import { Text } from '@/components/ui';
import { zonedParts } from '@/lib/dates';
import { space, useTheme, workspaceColor } from '@/theme';

import type { Objective } from '../data/types';
import { computePace, formatAmount, paceLabels } from './pace';

export function todayIso(timeZone: string): string {
  const p = zonedParts(new Date(), timeZone);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

/** Objectif : progression chiffrée, jauge avec repère « attendu aujourd'hui », statut de rythme. */
export function ObjectiveRow({ objective, timeZone }: { objective: Objective; timeZone: string }) {
  const { colors } = useTheme();
  const pace = computePace(objective, todayIso(timeZone));
  const statusColor =
    pace.status === 'behind' ? colors.danger : pace.status === 'ahead' || pace.status === 'done' ? colors.success : colors.textMuted;

  let hint = '';
  if (pace.status === 'done') hint = 'Objectif atteint.';
  else if (pace.neededPerWeek !== null && pace.daysLeft !== null) {
    hint =
      pace.daysLeft < 0
        ? 'Échéance dépassée.'
        : `${formatAmount(pace.neededPerWeek)} ${objective.unit} par semaine pour tenir l'échéance (rythme actuel : ${formatAmount(pace.currentPerWeek)}).`;
  } else hint = `Rythme actuel : ${formatAmount(pace.currentPerWeek)} ${objective.unit} par semaine.`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${objective.title}, ${formatAmount(objective.progress)} sur ${formatAmount(objective.target_value)} ${objective.unit}, ${paceLabels[pace.status]}`}
      onPress={() => router.push({ pathname: '/objective/[id]', params: { id: objective.id } })}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.neutralSoft : 'transparent' }]}
    >
      <View style={styles.top}>
        <Text variant="bodyStrong" numberOfLines={2} style={styles.title}>
          {objective.title}
        </Text>
        <Text variant="caption" style={{ color: statusColor, fontWeight: '600' }}>
          {paceLabels[pace.status]}
        </Text>
      </View>
      <View style={styles.numbers}>
        <Text variant="calloutStrong" style={[styles.tabular, { color: workspaceColor(colors, objective.workspace) }]}>
          {formatAmount(objective.progress)}
        </Text>
        <Text variant="callout" tone="subtle" style={styles.tabular}>
          / {formatAmount(objective.target_value)} {objective.unit}
        </Text>
      </View>
      <PaceBar ratio={pace.ratio} expected={pace.expected} showLegend />
      <Text variant="caption" tone="subtle">
        {hint}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: space.lg, paddingVertical: space.md + 2, gap: space.sm },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  title: { flex: 1 },
  numbers: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginBottom: 2 },
  tabular: { fontVariant: ['tabular-nums'] },
});
