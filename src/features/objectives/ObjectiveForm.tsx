import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Button, Chip, Segmented, Text, TextField } from '@/components/ui';
import { space } from '@/theme';

import type { ObjectiveInput, Workspace } from '../data/types';
import { deadlineOptions, formatDeadline } from './deadlines';

const WORKSPACES: readonly { value: Workspace; label: string }[] = [
  { value: 'pro', label: 'Pro' },
  { value: 'perso', label: 'Perso' },
  { value: 'partage', label: 'Partagé' },
];

const MODES: readonly { value: ObjectiveInput['progress_mode']; label: string }[] = [
  { value: 'tasks', label: 'Par les tâches' },
  { value: 'manual', label: 'À la main' },
];

export type ObjectiveFormProps = {
  initial?: Partial<ObjectiveInput>;
  timeZone: string;
  submitLabel: string;
  onSubmit: (input: ObjectiveInput) => Promise<void>;
};

/** Création / édition d'un objectif chiffré. */
export function ObjectiveForm({ initial, timeZone, submitLabel, onSubmit }: ObjectiveFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [workspace, setWorkspace] = useState<Workspace>(initial?.workspace ?? 'pro');
  const [target, setTarget] = useState(initial?.target_value ? String(initial.target_value) : '');
  const [unit, setUnit] = useState(initial?.unit ?? 'tâches');
  const [deadline, setDeadline] = useState<string | null>(initial?.deadline ?? deadlineOptions(timeZone)[0]?.date ?? null);
  const [mode, setMode] = useState<ObjectiveInput['progress_mode']>(initial?.progress_mode ?? 'tasks');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const targetValue = Number(target.replace(',', '.'));
  const valid = title.trim().length > 0 && Number.isFinite(targetValue) && targetValue > 0 && unit.trim().length > 0;

  async function submit() {
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ title: title.trim(), workspace, target_value: targetValue, unit: unit.trim(), deadline, progress_mode: mode });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <View style={styles.form}>
      <TextField label="Objectif" value={title} onChangeText={setTitle} placeholder="Ex. Décrocher 20 rendez-vous prospects" autoFocus={!initial} />
      <View style={styles.row}>
        <View style={styles.target}>
          <TextField
            label="Cible"
            value={target}
            onChangeText={setTarget}
            placeholder="20"
            keyboardType={Platform.OS === 'ios' ? 'decimal-pad' : 'numeric'}
          />
        </View>
        <View style={styles.flex}>
          <TextField label="Unité" value={unit} onChangeText={setUnit} placeholder="rendez-vous, km, pages…" />
        </View>
      </View>

      <View style={styles.field}>
        <Text variant="label" tone="muted">
          Espace
        </Text>
        <Segmented options={WORKSPACES} value={workspace} onChange={setWorkspace} />
      </View>

      <View style={styles.field}>
        <Text variant="label" tone="muted">
          Échéance {deadline ? `· ${formatDeadline(deadline)}` : ''}
        </Text>
        <View style={styles.chips}>
          {deadlineOptions(timeZone).map((o) => (
            <Chip key={o.key} label={o.label} selected={o.date === deadline} onPress={() => setDeadline(o.date)} />
          ))}
        </View>
      </View>

      <View style={styles.field}>
        <Text variant="label" tone="muted">
          Progression
        </Text>
        <Segmented options={MODES} value={mode} onChange={setMode} />
        <Text variant="caption" tone="subtle">
          {mode === 'tasks'
            ? 'Chaque tâche terminée rattachée à cet objectif compte pour 1. L’IA rattache les tâches de tes notes quand c’est clair.'
            : 'Tu mets à jour le compteur toi-même (ex. kilomètres courus).'}
        </Text>
      </View>

      {error && (
        <Text variant="callout" tone="danger">
          {error}
        </Text>
      )}
      <Button label={submitLabel} disabled={!valid} loading={busy} onPress={() => void submit()} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: space.lg },
  row: { flexDirection: 'row', gap: space.md },
  target: { width: 110 },
  flex: { flex: 1 },
  field: { gap: space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
