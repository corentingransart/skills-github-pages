import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Checkbox, Chip, IconButton, Text } from '@/components/ui';
import { webTransition } from '@/components/ui/hover';
import { dueBucket, formatDue, quickDateOptions } from '@/lib/dates';
import { space, type, useTheme, workspaceColor, workspaceLabels } from '@/theme';

import { useData } from '../data/DataProvider';
import type { Task } from '../data/types';

export type TaskRowProps = {
  task: Task;
  /** Première priorité : anneau ambre. */
  focus?: boolean;
  /** Affiche l'espace (utile quand le filtre est sur « Tout »). */
  showWorkspace?: boolean;
  /** Grand écran : une ligne, détails alignés à droite (façon Linear). */
  dense?: boolean;
};

function tap() {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
}

/** Ligne de tâche : cocher, ouvrir le détail, repousser en deux touches. */
export function TaskRow({ task, focus = false, showWorkspace = true, dense = false }: TaskRowProps) {
  const { colors } = useTheme();
  const { timeZone, objectives, completeTask, updateTask, showToast } = useData();
  const [postponing, setPostponing] = useState(false);
  // Ligne dense sur un écran moyen : on garde la place pour le titre.
  const roomy = useWindowDimensions().width >= 1280;
  const [checked, setChecked] = useState(false);
  const [hovered, setHovered] = useState(false);
  const metaStyle = dense ? type.rowMeta : undefined;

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
        // Conteneur sans rôle : sert seulement au survol (pas un bouton dans un bouton).
        focusable={false}
        tabIndex={-1}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        style={[styles.row, dense && styles.denseRow, webTransition, dense && hovered && { backgroundColor: colors.surfaceRaised }]}
      >
        <Checkbox checked={checked} focus={focus} size={dense ? 18 : 22} label={`Terminer : ${task.title}`} onPress={onCheck} />
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Ouvre le détail de la tâche"
          onPress={() => router.push({ pathname: '/task/[id]', params: { id: task.id } })}
          style={({ pressed }) => [styles.body, dense && styles.denseBody, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Text
            variant={dense ? 'callout' : 'body'}
            numberOfLines={dense ? 1 : 2}
            style={[dense && type.row, dense && styles.denseTitle, checked && { color: colors.textSubtle, textDecorationLine: 'line-through' }]}
          >
            {task.title}
          </Text>
          {hasMeta && (
            <View style={[styles.meta, dense && styles.denseMeta]}>
              {showWorkspace && (
                <View style={[styles.ws, styles.noShrink]}>
                  <View style={[styles.dot, { backgroundColor: workspaceColor(colors, task.workspace) }]} />
                  <Text variant="caption" tone="subtle" style={metaStyle}>
                    {workspaceLabels[task.workspace]}
                  </Text>
                </View>
              )}
              {task.due_date && (
                <Text variant="caption" numberOfLines={1} style={[metaStyle, styles.noShrink, { color: overdue ? colors.danger : colors.textSubtle }]}>
                  {formatDue(task.due_date, timeZone)}
                </Text>
              )}
              {task.priority === 'high' && (!dense || roomy) && (
                <Text variant="caption" tone="subtle" numberOfLines={1} style={[metaStyle, styles.noShrink]}>
                  Prioritaire
                </Text>
              )}
              {objective && (!dense || roomy) && (
                <View style={[styles.ws, dense && styles.denseObjective]}>
                  <Ionicons name="flag-outline" size={11} color={colors.textSubtle} />
                  <Text variant="caption" tone="subtle" numberOfLines={1} style={[metaStyle, styles.objective]}>
                    {objective.title}
                  </Text>
                </View>
              )}
              {task.postpone_count >= 2 && (
                <Text variant="caption" tone="subtle" numberOfLines={1} style={[metaStyle, styles.noShrink]}>
                  Repoussée {task.postpone_count}×
                </Text>
              )}
            </View>
          )}
        </Pressable>
        <IconButton
          icon={postponing ? 'close' : 'arrow-redo-outline'}
          size={18}
          label={postponing ? 'Fermer' : `Repousser : ${task.title}`}
          onPress={() => setPostponing((v) => !v)}
          // Sur ordinateur, l'action n'apparaît qu'au survol de la ligne : la liste reste calme.
          hidden={dense && !hovered && !postponing}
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
  denseRow: { minHeight: 40, paddingVertical: 6, gap: space.md },
  denseBody: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  denseTitle: { flex: 1 },
  denseMeta: { flexWrap: 'nowrap', flexShrink: 1, maxWidth: '55%' },
  denseObjective: { maxWidth: 170, flexShrink: 1 },
  noShrink: { flexShrink: 0 },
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
