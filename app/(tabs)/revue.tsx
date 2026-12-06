import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { CloseButton } from '@/components/layout/CloseButton';
import { Chip, Screen, Section, Separator, Text } from '@/components/ui';
import { filterByWorkspace, useData } from '@/features/data/DataProvider';
import type { Task } from '@/features/data/types';
import { formatDue, quickDateOptions } from '@/lib/dates';
import { humanError } from '@/features/feedback/status';
import { space, useTheme, workspaceLabels } from '@/theme';

/** Seuil de la revue hebdo (CLAUDE.md, section 10). */
const REVIEW_MIN_POSTPONES = 3;

export default function RevueScreen() {
  const { tasks, filter } = useData();
  const stuck = filterByWorkspace(tasks, filter)
    .filter((t) => t.postpone_count >= REVIEW_MIN_POSTPONES)
    .sort((a, b) => b.postpone_count - a.postpone_count);

  return (
    <Screen title="À trancher" subtitle="Repoussées 3 fois ou plus : replanifie, archive ou supprime, une bonne fois." headerRight={<CloseButton />}>
      {stuck.length === 0 ? (
        <Text tone="muted">
          Rien qui traîne. Les tâches repoussées {REVIEW_MIN_POSTPONES} fois ou plus apparaîtront ici, pour les replanifier, les archiver ou
          les supprimer.
        </Text>
      ) : (
        <Section title={`${stuck.length} à trancher`}>
          {stuck.map((t, i) => (
            <Fragment key={t.id}>
              {i > 0 && <Separator inset={space.lg} />}
              <StuckRow task={t} />
            </Fragment>
          ))}
        </Section>
      )}
    </Screen>
  );
}

function StuckRow({ task }: { task: Task }) {
  const { colors } = useTheme();
  const { timeZone, updateTask, deleteTask, showToast } = useData();

  async function run(action: () => Promise<void>, message: string) {
    try {
      await action();
      showToast(message);
    } catch (e) {
      showToast(humanError(e, 'save'));
    }
  }

  return (
    <View style={styles.row}>
      <Text variant="bodyStrong">{task.title}</Text>
      <Text variant="caption" tone="subtle">
        {workspaceLabels[task.workspace]} · repoussée {task.postpone_count} fois
        {task.due_date ? ` · ${formatDue(task.due_date, timeZone)}` : ''}
      </Text>
      <View style={styles.actions}>
        {quickDateOptions(timeZone, null)
          .slice(1, 3)
          .map((o) => (
            <Chip
              key={o.key}
              label={o.label}
              onPress={() => void run(() => updateTask(task.id, { due_date: o.date.toISOString() }), `Replanifiée : ${o.label.toLowerCase()}`)}
            />
          ))}
        <Chip label="Archiver" onPress={() => void run(() => updateTask(task.id, { status: 'archived' }), 'Archivée')} />
        <Chip
          label="Supprimer"
          icon={<View style={[styles.dot, { backgroundColor: colors.danger }]} />}
          onPress={() => void run(() => deleteTask(task.id), 'Supprimée')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
