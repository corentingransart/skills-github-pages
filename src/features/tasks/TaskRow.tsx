import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Checkbox, Chip, IconButton, Text } from '@/components/ui';
import { webTransition } from '@/components/ui/hover';
import { dueBucket, formatDue, quickDateOptions } from '@/lib/dates';
import { successFeedback, tapFeedback } from '@/lib/feedback';
import { space, type, useTheme, workspaceColor, workspaceLabels } from '@/theme';

import { humanError, postponeMessage } from '../feedback/status';
import { useData } from '../data/DataProvider';
import type { Task } from '../data/types';
import { nextPostponeCount } from './sort';

export type TaskRowProps = {
  task: Task;
  /** Première priorité : anneau ambre. */
  focus?: boolean;
  /** Affiche l'espace (utile quand le filtre est sur « Tout »). */
  showWorkspace?: boolean;
  /** Grand écran : une ligne, détails alignés à droite (façon Linear). */
  dense?: boolean;
  /** Planning : l'heure est déjà affichée à gauche de la ligne. */
  hideDue?: boolean;
  /** Planning, bloc « sans date » : le bouton « Planifier » remplace le calendrier de la ligne. */
  hideDateAction?: boolean;
};

const tap = tapFeedback;

/** Ligne de tâche : cocher, ouvrir le détail, repousser en deux touches. */
export function TaskRow({ task, focus = false, showWorkspace = true, dense = false, hideDue = false, hideDateAction = false }: TaskRowProps) {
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
    successFeedback();
    setChecked(true);
    // Laisse voir la coche une fraction de seconde avant de retirer la ligne.
    setTimeout(() => completeTask(task.id), 220);
  }

  async function postpone(date: Date, label: string) {
    setPostponing(false);
    tap();
    try {
      await updateTask(task.id, { due_date: date.toISOString() });
      showToast(postponeMessage(label, nextPostponeCount(task, date)));
    } catch (e) {
      showToast(humanError(e, 'save'));
    }
  }

  const hasMeta = showWorkspace || (Boolean(task.due_date) && !hideDue) || Boolean(objective) || task.priority === 'high' || task.postpone_count >= 2;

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
        {/* Retard : un trait rouge sur le bord, repérable sans lire la ligne. */}
        {overdue && <View style={[styles.overdueBar, { backgroundColor: colors.danger }]} />}
        <Checkbox
          checked={checked}
          focus={focus}
          danger={overdue && !focus}
          color={workspaceColor(colors, task.workspace)}
          size={dense ? 18 : 22}
          label={`Terminer : ${task.title}`}
          onPress={onCheck}
        />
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
                  <Text variant="caption" style={[metaStyle, { color: workspaceColor(colors, task.workspace) }]}>
                    {workspaceLabels[task.workspace]}
                  </Text>
                </View>
              )}
              {task.due_date && !hideDue && (
                <View style={[styles.ws, styles.noShrink]}>
                  {overdue && <Ionicons name="alert-circle" size={13} color={colors.danger} />}
                  <Text
                    variant="caption"
                    numberOfLines={1}
                    style={[metaStyle, overdue && styles.overdueText, { color: overdue ? colors.danger : colors.textSubtle }]}
                  >
                    {overdue ? `En retard · ${formatDue(task.due_date, timeZone)}` : formatDue(task.due_date, timeZone)}
                  </Text>
                </View>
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
        {!hideDateAction && (
        <IconButton
          // Calendrier + flèche : « changer la date » se comprend mieux qu'une flèche seule.
          icon={postponing ? 'close' : 'calendar-outline'}
          size={18}
          label={postponing ? 'Fermer' : `Repousser : ${task.title}`}
          onPress={() => setPostponing((v) => !v)}
          // Sur ordinateur, l'action n'apparaît qu'au survol de la ligne : la liste reste calme.
          hidden={dense && !hovered && !postponing}
        />
        )}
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
  overdueBar: { position: 'absolute', left: 0, top: 10, bottom: 10, width: 3, borderTopRightRadius: 2, borderBottomRightRadius: 2 },
  overdueText: { fontFamily: 'Inter_600SemiBold' },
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
