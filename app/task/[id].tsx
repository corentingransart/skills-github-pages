import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import { Button, Chip, Screen, Segmented, Text } from '@/components/ui';
import { useData } from '@/features/data/DataProvider';
import type { TaskPriority, Workspace } from '@/features/data/types';
import { formatDue, quickDateOptions } from '@/lib/dates';
import { radius, space, type, useTheme } from '@/theme';

const WORKSPACES: readonly { value: Workspace; label: string }[] = [
  { value: 'pro', label: 'Pro' },
  { value: 'perso', label: 'Perso' },
  { value: 'partage', label: 'Partagé' },
];

const PRIORITIES: readonly { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'Basse' },
  { value: 'medium', label: 'Normale' },
  { value: 'high', label: 'Haute' },
];

export default function TaskScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { tasks, objectives, timeZone, updateTask, deleteTask, completeTask } = useData();
  const task = tasks.find((t) => t.id === id);
  const [title, setTitle] = useState(task?.title ?? '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (task) setTitle(task.title);
    // Seulement à l'ouverture : la saisie en cours ne doit pas être écrasée.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task?.id]);

  if (!task) {
    return (
      <Screen edges={[]}>
        <Text tone="muted">Cette tâche est terminée, archivée ou supprimée.</Text>
        <Button label="Fermer" variant="secondary" size="md" onPress={() => router.back()} />
      </Screen>
    );
  }

  const save = async (patch: Parameters<typeof updateTask>[1]) => {
    try {
      setError(null);
      await updateTask(task.id, patch);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const saveTitle = () => {
    const t = title.trim();
    if (t && t !== task.title) void save({ title: t });
  };

  const relevantObjectives = objectives.filter((o) => o.workspace === task.workspace || o.id === task.objective_id);

  return (
    <Screen edges={[]}>
      <TextInput
        value={title}
        onChangeText={setTitle}
        onBlur={saveTitle}
        onSubmitEditing={saveTitle}
        blurOnSubmit
        multiline
        accessibilityLabel="Titre"
        selectionColor={colors.accent}
        style={[type.title, styles.title, { color: colors.text }, Platform.OS === 'web' && styles.noOutline]}
      />

      <Field label="Échéance">
        <Text variant="body">{task.due_date ? formatDue(task.due_date, timeZone) : 'Sans date'}</Text>
        <View style={styles.chips}>
          {quickDateOptions(timeZone, task.due_date, undefined, { onlyAfterCurrent: false }).map((o) => (
            <Chip key={o.key} label={o.label} onPress={() => void save({ due_date: o.date.toISOString() })} />
          ))}
          {task.due_date && <Chip label="Sans date" onPress={() => void save({ due_date: null })} />}
        </View>
        {task.postpone_count > 0 && (
          <Text variant="caption" tone="subtle">
            Repoussée {task.postpone_count} fois.
          </Text>
        )}
      </Field>

      <Field label="Espace">
        <Segmented options={WORKSPACES} value={task.workspace} onChange={(workspace) => void save({ workspace })} />
      </Field>

      <Field label="Priorité">
        <Segmented options={PRIORITIES} value={task.priority} onChange={(priority) => void save({ priority })} />
      </Field>

      <Field label="Objectif">
        {relevantObjectives.length === 0 ? (
          <Text variant="callout" tone="subtle">
            Aucun objectif dans cet espace.
          </Text>
        ) : (
          <View style={styles.chips}>
            <Chip label="Aucun" selected={!task.objective_id} onPress={() => void save({ objective_id: null })} />
            {relevantObjectives.map((o) => (
              <Chip key={o.id} label={o.title} selected={task.objective_id === o.id} onPress={() => void save({ objective_id: o.id })} />
            ))}
          </View>
        )}
      </Field>

      {error && (
        <Text variant="callout" tone="danger">
          {error}
        </Text>
      )}

      <View style={styles.actions}>
        <Button
          label="Terminer"
          variant="secondary"
          onPress={() => {
            completeTask(task.id);
            router.back();
          }}
        />
        <View style={styles.row}>
          <View style={styles.flex}>
            <Button
              label="Archiver"
              variant="ghost"
              size="md"
              onPress={() => void save({ status: 'archived' }).then(() => router.back())}
            />
          </View>
          <View style={styles.flex}>
            <Button label="Supprimer" variant="danger" size="md" onPress={() => void deleteTask(task.id).then(() => router.back())} />
          </View>
        </View>
      </View>
    </Screen>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text variant="label" tone="subtle">
        {label}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { padding: 0, borderRadius: radius.sm },
  noOutline: { outlineStyle: 'none' } as object,
  field: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  actions: { gap: space.sm, marginTop: space.md },
  row: { flexDirection: 'row', gap: space.sm },
  flex: { flex: 1 },
});
