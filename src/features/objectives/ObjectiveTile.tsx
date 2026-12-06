import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Ring } from '@/components/charts';
import { PressableScale, Text } from '@/components/ui';
import { isHovered, webTransition } from '@/components/ui/hover';
import { radius, space, type, useTheme, workspaceColor, workspaceLabels } from '@/theme';

import type { Objective } from '../data/types';
import { todayIso } from './ObjectiveRow';
import { computePace, formatAmount, paceLabels } from './pace';

/**
 * Objectif en tuile (grille de deux, comme les cartes de Fitness) : anneau de la couleur de l'espace,
 * chiffre clé, et la comparaison « attendu aujourd'hui » écrite en toutes lettres (plus de repère à deviner).
 */
export function ObjectiveTile({ objective, timeZone }: { objective: Objective; timeZone: string }) {
  const { colors } = useTheme();
  const pace = computePace(objective, todayIso(timeZone));
  const color = workspaceColor(colors, objective.workspace);
  const statusColor =
    pace.status === 'behind' ? colors.danger : pace.status === 'ahead' || pace.status === 'done' ? colors.success : colors.textMuted;
  const pct = Math.round(pace.ratio * 100);
  const expected = pace.expected === null ? null : Math.round(Math.min(1, pace.expected) * 100);

  return (
    <View style={styles.cell}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${objective.title}, ${formatAmount(objective.progress)} sur ${formatAmount(objective.target_value)} ${objective.unit}, ${pct} %${expected !== null ? `, attendu ${expected} %` : ''}, ${paceLabels[pace.status]}`}
        onPress={() => router.push({ pathname: '/objective/[id]', params: { id: objective.id } })}
        style={(state) => [
          styles.card,
          webTransition,
          { backgroundColor: isHovered(state) ? colors.surfaceRaised : colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[type.blockTitle, styles.title, { color: colors.text }]} numberOfLines={2}>
          {objective.title}
        </Text>
        <View style={styles.middle}>
          <Ring progress={pace.ratio} color={color} size={52} stroke={7}>
            <Text style={[styles.pct, { color }]}>{pct} %</Text>
          </Ring>
          <View style={styles.flex}>
            <Text style={[type.stat, { color }]} numberOfLines={1}>
              {formatAmount(objective.progress)}
            </Text>
            <Text tone="subtle" style={type.rowMeta} numberOfLines={1}>
              / {formatAmount(objective.target_value)} {objective.unit}
            </Text>
          </View>
        </View>
        <View>
          <Text style={[type.rowMeta, { color: statusColor, fontFamily: 'Inter_600SemiBold' }]} numberOfLines={1}>
            {paceLabels[pace.status]}
          </Text>
          {/* Plus de repère à deviner : la cible du jour est écrite. */}
          <Text tone="subtle" style={type.rowMeta} numberOfLines={1}>
            {expected !== null && pace.status !== 'done' ? `Attendu : ${expected} %` : workspaceLabels[objective.workspace]}
          </Text>
        </View>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  cell: { flexGrow: 1, flexBasis: '46%', minWidth: 150 },
  card: { borderRadius: radius.xl - 4, borderWidth: StyleSheet.hairlineWidth, padding: space.md + 2, gap: space.sm, minHeight: 172 },
  title: { minHeight: 36 },
  middle: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pct: { fontFamily: 'Inter_600SemiBold', fontSize: 11, fontVariant: ['tabular-nums'] },
  flex: { flex: 1 },
});
