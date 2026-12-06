import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { PaceBar } from '@/components/charts';
import { Text } from '@/components/ui';
import { isFocused, isHovered, webTransition } from '@/components/ui/hover';
import { radius, space, type, useTheme, workspaceColor, workspaceLabels, workspaceSoft } from '@/theme';

import type { Objective } from '../data/types';
import { todayIso } from './ObjectiveRow';
import { computePace, formatAmount, paceLabels } from './pace';

/** Carte d'objectif pour la grille d'Aujourd'hui : chiffre clé, jauge, rythme, badge d'espace. */
export function ObjectiveCard({ objective, timeZone }: { objective: Objective; timeZone: string }) {
  const { colors } = useTheme();
  const pace = computePace(objective, todayIso(timeZone));
  const statusColor =
    pace.status === 'behind' ? colors.danger : pace.status === 'ahead' || pace.status === 'done' ? colors.success : colors.textMuted;
  const shared = objective.workspace === 'partage';

  let hint = '';
  if (pace.status === 'done') hint = 'Objectif atteint';
  else if (pace.neededPerWeek !== null && pace.daysLeft !== null)
    hint = pace.daysLeft < 0 ? 'Échéance dépassée' : `${formatAmount(pace.neededPerWeek)} / sem. pour tenir · ${pace.daysLeft} j restants`;
  else hint = `${formatAmount(pace.currentPerWeek)} / sem. en moyenne`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${objective.title}, ${formatAmount(objective.progress)} sur ${formatAmount(objective.target_value)} ${objective.unit}, ${paceLabels[pace.status]}`}
      onPress={() => router.push({ pathname: '/objective/[id]', params: { id: objective.id } })}
      style={(state) => [
        styles.card,
        webTransition,
        {
          backgroundColor: isHovered(state) ? colors.surfaceRaised : colors.surface,
          borderColor: isFocused(state) ? colors.focusRing : isHovered(state) ? colors.borderStrong : colors.border,
          opacity: state.pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={styles.top}>
        <View style={[styles.badge, { backgroundColor: workspaceSoft(colors, objective.workspace) }]}>
          {shared ? (
            <Ionicons name="people-outline" size={12} color={workspaceColor(colors, objective.workspace)} />
          ) : (
            <View style={[styles.dot, { backgroundColor: workspaceColor(colors, objective.workspace) }]} />
          )}
          <Text style={[type.rowMeta, styles.badgeText, { color: workspaceColor(colors, objective.workspace) }]}>
            {workspaceLabels[objective.workspace]}
          </Text>
        </View>
        <Text style={[type.rowMeta, { color: statusColor, fontFamily: 'Inter_500Medium' }]}>
          {paceLabels[pace.status]}
        </Text>
      </View>

      <Text numberOfLines={2} style={[type.row, styles.title, { color: colors.text }]}>
        {objective.title}
      </Text>

      <View style={styles.numbers}>
        <Text style={[type.stat, { color: workspaceColor(colors, objective.workspace) }]}>{formatAmount(objective.progress)}</Text>
        <Text tone="subtle" style={[type.rowMeta, styles.tabular]}>
          / {formatAmount(objective.target_value)} {objective.unit}
        </Text>
        <Text tone="muted" style={[type.rowMeta, styles.percent]}>
          {Math.round(pace.ratio * 100)} %
        </Text>
      </View>

      <PaceBar ratio={pace.ratio} expected={pace.expected} height={6} showLegend />
      <Text tone="subtle" numberOfLines={1} style={type.rowMeta}>
        {hint}
      </Text>
    </Pressable>
  );
}

/** Emplacement vide de la grille : invite à créer un objectif. */
export function NewObjectiveCard() {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/objective/new')}
      style={(state) => [
        styles.card,
        styles.empty,
        webTransition,
        {
          borderColor: isFocused(state) || isHovered(state) ? colors.textSubtle : colors.borderStrong,
          backgroundColor: isHovered(state) ? colors.surface : 'transparent',
          opacity: state.pressed ? 0.7 : 1,
        },
      ]}
    >
      <Ionicons name="add" size={20} color={colors.textMuted} />
      <Text style={[type.blockTitle, { color: colors.textMuted }]}>Nouvel objectif</Text>
      <Text tone="subtle" style={[type.rowMeta, styles.center]}>
        Un chiffre, une échéance : tu sais chaque jour si tu tiens le rythme.
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 220, borderRadius: radius.md, borderWidth: 1, padding: space.lg, gap: space.sm },
  empty: { borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: space.xs, minHeight: 160 },
  center: { textAlign: 'center', maxWidth: 240 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  badgeText: {},
  dot: { width: 6, height: 6, borderRadius: 3 },
  title: { minHeight: 20, fontFamily: 'Inter_500Medium' },
  numbers: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: space.xs },
  tabular: { fontVariant: ['tabular-nums'] },
  percent: { marginLeft: 'auto' },
});
