import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip, PressableScale, Text } from '@/components/ui';
import { dueBucket, formatDue, quickDateOptions } from '@/lib/dates';

import { nextPostponeCount } from './sort';
import { successFeedback } from '@/lib/feedback';
import { radius, space, type, useTheme, workspaceColor, workspaceLabels, workspaceSoft } from '@/theme';

import { humanError, postponeMessage } from '../feedback/status';
import { useData } from '../data/DataProvider';
import type { Task } from '../data/types';

/**
 * LA tâche à faire maintenant, en relief : c'est le « point focal » de Fokaly (le point ambre du logo).
 * Une seule par écran. Terminer ou repousser en une touche.
 */
export function FocusCard({ task }: { task: Task }) {
  const { colors, scheme } = useTheme();
  const { timeZone, objectives, completeTask, updateTask, showToast } = useData();
  const [postponing, setPostponing] = useState(false);
  const [done, setDone] = useState(false);
  const overdue = dueBucket(task.due_date, timeZone) === 'overdue';
  const objective = task.objective_id ? objectives.find((o) => o.id === task.objective_id) : undefined;
  const ws = workspaceColor(colors, task.workspace);

  function finish() {
    successFeedback();
    setDone(true);
    setTimeout(() => completeTask(task.id), 260);
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surfaceRaised,
          borderColor: overdue ? colors.danger : colors.borderStrong,
          shadowOpacity: scheme === 'dark' ? 0.5 : 0.1,
        },
      ]}
    >
      <View style={styles.eyebrow}>
        {/* Le point ambre du logo : ce qui compte maintenant. */}
        <View style={[styles.focusDot, { backgroundColor: colors.accent }]} />
        <Text variant="label" style={{ color: overdue ? colors.danger : colors.accentText }}>
          {overdue ? 'En retard · à faire maintenant' : 'À faire maintenant'}
        </Text>
      </View>

      <PressableScale
        haptic={false}
        accessibilityRole="button"
        accessibilityHint="Ouvre le détail de la tâche"
        onPress={() => router.push({ pathname: '/task/[id]', params: { id: task.id } })}
      >
        <Text style={[type.title, styles.title, { color: colors.text }, done && { color: colors.textSubtle, textDecorationLine: 'line-through' }]}>
          {task.title}
        </Text>
      </PressableScale>

      <View style={styles.meta}>
        <View style={[styles.badge, { backgroundColor: workspaceSoft(colors, task.workspace) }]}>
          <View style={[styles.dot, { backgroundColor: ws }]} />
          <Text variant="caption" style={{ color: ws, fontFamily: 'Inter_600SemiBold' }}>
            {workspaceLabels[task.workspace]}
          </Text>
        </View>
        {task.due_date && (
          <View style={[styles.badge, { backgroundColor: overdue ? colors.dangerSoft : colors.neutralSoft }]}>
            <Ionicons name={overdue ? 'alert-circle' : 'time-outline'} size={13} color={overdue ? colors.danger : colors.textMuted} />
            <Text variant="caption" style={{ color: overdue ? colors.danger : colors.textMuted, fontFamily: 'Inter_500Medium' }}>
              {formatDue(task.due_date, timeZone)}
            </Text>
          </View>
        )}
        {objective && (
          <View style={[styles.badge, { backgroundColor: colors.neutralSoft }]}>
            <Ionicons name="flag-outline" size={12} color={colors.textMuted} />
            <Text variant="caption" tone="muted" numberOfLines={1} style={styles.objective}>
              {objective.title}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Terminer : ${task.title}`}
          haptic={false}
          onPress={finish}
          style={[styles.primary, { backgroundColor: done ? colors.success : colors.text }]}
        >
          <Ionicons name="checkmark" size={18} color={colors.background} />
          <Text variant="calloutStrong" style={{ color: colors.background }}>
            {done ? 'Bravo' : 'Terminé'}
          </Text>
        </PressableScale>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`Repousser : ${task.title}`}
          onPress={() => setPostponing((v) => !v)}
          style={[styles.secondary, { borderColor: colors.borderStrong }]}
        >
          <Ionicons name={postponing ? 'close' : 'calendar-outline'} size={16} color={colors.text} />
          <Text variant="calloutStrong">{postponing ? 'Fermer' : 'Repousser'}</Text>
        </PressableScale>
      </View>

      {postponing && (
        <View style={styles.postpone}>
          {quickDateOptions(timeZone, task.due_date).map((o) => (
            <Chip
              key={o.key}
              label={o.label}
              onPress={() => {
                setPostponing(false);
                updateTask(task.id, { due_date: o.date.toISOString() })
                  .then(() => showToast(postponeMessage(o.label, nextPostponeCount(task, o.date))))
                  .catch((e: unknown) => showToast(humanError(e, 'save')));
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.lg,
    gap: space.md,
    shadowColor: '#000',
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  eyebrow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  focusDot: { width: 10, height: 10, borderRadius: 5 },
  title: { fontSize: 24, lineHeight: 30, letterSpacing: -0.6 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: radius.pill, maxWidth: '100%' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  objective: { flexShrink: 1 },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.xs },
  primary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 46, paddingHorizontal: space.xl, borderRadius: radius.pill },
  secondary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 46, paddingHorizontal: space.lg, borderRadius: radius.pill, borderWidth: 1 },
  postpone: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
