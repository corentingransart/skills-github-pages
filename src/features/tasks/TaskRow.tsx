import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { Checkbox, Chip, IconButton, Text } from '@/components/ui';
import { dueBucket, formatDue, quickDateOptions } from '@/lib/dates';
import { space, useTheme, workspaceColor, workspaceLabels } from '@/theme';

import { useData } from '../data/DataProvider';
import type { Task } from '../data/types';

export type TaskRowProps = {
  task: Task;
  /** Première priorité : anneau ambre. */
  focus?: boolean;
  /** Affiche l'espace (utile quand le filtre est sur « Tout »). */
  showWorkspace?: boolean;
};

function tap() {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
}

/** Ligne de tâche : cocher, ouvrir le détail, repousser en deux touches. */
export function TaskRow({ task, focus = false, showWorkspace = true }: TaskRowProps) {
  const { colors } = useTheme();
  const { timeZone, objectives, completeTask, updateTask, showToast } = useData();
  const [postponing, setPostponing] = useState(false);
  const [checked, setChecked] = useState(false);

  const overdue = dueBucket(task.due_date, timeZone) === 'overdue';
  const objective = task.objective_id ? objectives.find((o) => o.id === task.objective_id) : undefined;

  function onCheck() {
    tap();
    setChecked(true);
    // Laisse voir la coche une fraction de seconde avant de retirer la ligne.
    setTimeout(() => completeTask(task.id), 220);
  }

  async function postpone(date: Date, label: string) {
    setPostponing(false);
    tap();
    try {
      await updateTask(task.id, { due_date: date.toISOString() });
      showToast(`Repoussée : ${label.toLowerCase()}`);
    } catch {
      showToast('Impossible de repousser la tâche');
    }
  }

  const hasMeta = showWorkspace || Boolean(task.due_date) || Boolean(objective) || task.priority === 'high' || task.postpone_count >= 2;

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Ouvre le détail de la tâche"
        onPress={() => router.push({ pathname: '/task/[id]', params: { id: task.id } })}
        style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.neutralSoft : 'transparent' }]}
      >
        <Checkbox checked={checked} focus={focus} label={`Terminer : ${task.title}`} onPress={onCheck} />
        <View style={styles.body}>
          <Text variant="body" numberOfLines={2} style={checked && { color: colors.textSubtle, textDecorationLine: 'line-through' }}>
            {task.title}
          </Text>
          {hasMeta && (
            <View style={styles.meta}>
              {showWorkspace && (
                <View style={styles.ws}>
                  <View style={[styles.dot, { backgroundColor: workspaceColor(colors, task.workspace) }]} />
                  <Text variant="caption" tone="subtle">
                    {workspaceLabels[task.workspace]}
                  </Text>
                </View>
              )}
              {task.due_date && (
                <Text variant="caption" style={{ color: overdue ? colors.danger : colors.textSubtle }}>
                  {formatDue(task.due_date, timeZone)}
                </Text>
              )}
              {task.priority === 'high' && (
                <Text variant="caption" tone="subtle">
                  Prioritaire
                </Text>
              )}
              {objective && (
                <View style={styles.ws}>
                  <Ionicons name="flag-outline" size={11} color={colors.textSubtle} />
                  <Text variant="caption" tone="subtle" numberOfLines={1} style={styles.objective}>
                    {objective.title}
                  </Text>
                </View>
              )}
              {task.postpone_count >= 2 && (
                <Text variant="caption" tone="subtle">
                  Repoussée {task.postpone_count}×
                </Text>
              )}
            </View>
          )}
        </View>
        <IconButton
          icon={postponing ? 'close' : 'arrow-redo-outline'}
          size={18}
          label={postponing ? 'Fermer' : `Repousser : ${task.title}`}
          onPress={() => setPostponing((v) => !v)}
        />
      </Pressable>
      {postponing && (
        <View style={styles.postpone}>
          <Text variant="caption" tone="subtle">
            Repousser à
          </Text>
          {quickDateOptions(timeZone, task.due_date).map((o) => (
            <Chip key={o.key} label={o.label} onPress={() => void postpone(o.date, o.label)} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingLeft: space.lg, paddingRight: space.sm, paddingVertical: space.md, minHeight: 56 },
  body: { flex: 1, gap: 2 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.md, rowGap: 2 },
  ws: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: 220 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  objective: { flexShrink: 1 },
  postpone: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.sm,
    paddingLeft: 50,
    paddingRight: space.lg,
    paddingBottom: space.md,
  },
});
