import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import { Checkbox, Chip, IconButton, Text } from '@/components/ui';
import { formatDue, quickDateOptions } from '@/lib/dates';
import { space, type, useTheme, workspaceColor, workspaceLabels, type Workspace } from '@/theme';

import type { Objective, ProposedTask } from '../data/types';

const NEXT_WS: Record<Workspace, Workspace> = { pro: 'perso', perso: 'partage', partage: 'pro' };

export type Proposal = ProposedTask & { key: string; accepted: boolean; /** Titre d'une tâche existante qui ressemble à celle-ci. */ duplicateOf?: string | null };

export type ProposalRowProps = {
  proposal: Proposal;
  timeZone: string;
  objectives: Objective[];
  onChange: (next: Proposal) => void;
  onRemove: () => void;
};

/** Tâche proposée par l'IA : tout se corrige d'une touche avant l'ajout. */
export function ProposalRow({ proposal: p, timeZone, objectives, onChange, onRemove }: ProposalRowProps) {
  const { colors } = useTheme();
  const [editingDate, setEditingDate] = useState(false);
  const objective = p.objective_id ? objectives.find((o) => o.id === p.objective_id) : undefined;

  return (
    <View style={[styles.row, !p.accepted && !p.duplicateOf && { opacity: 0.45 }]}>
      <Checkbox checked={p.accepted} label={`Garder : ${p.title}`} onPress={() => onChange({ ...p, accepted: !p.accepted })} />
      <View style={styles.body}>
        <TextInput
          value={p.title}
          onChangeText={(title) => onChange({ ...p, title })}
          accessibilityLabel="Titre de la tâche"
          // Sur le web, une zone multiligne réserve deux lignes même pour un titre court.
          multiline={Platform.OS !== 'web'}
          style={[type.body, styles.title, { color: colors.text }, Platform.OS === 'web' && styles.noOutline]}
          selectionColor={colors.accent}
        />
        {p.duplicateOf && (
          <View style={styles.dup}>
            <Ionicons name="copy-outline" size={13} color={colors.warning} />
            <Text variant="caption" style={{ color: colors.warning, flexShrink: 1 }}>
              Déjà dans tes tâches : « {p.duplicateOf} ». Coche pour l’ajouter quand même.
            </Text>
          </View>
        )}
        <View style={styles.chips}>
          <Chip
            label={workspaceLabels[p.workspace]}
            accessibilityLabel={`Rangée dans ${workspaceLabels[p.workspace]} par l’IA. Toucher pour passer en ${workspaceLabels[NEXT_WS[p.workspace]]}`}
            tint={{ color: workspaceColor(colors, p.workspace), soft: colors[`${p.workspace}Soft`] }}
            icon={<Ionicons name="swap-horizontal" size={12} color={workspaceColor(colors, p.workspace)} />}
            onPress={() => onChange({ ...p, workspace: NEXT_WS[p.workspace] })}
          />
          <Chip
            label={p.due_date ? formatDue(p.due_date, timeZone) : 'Sans date'}
            icon={<Ionicons name="calendar-outline" size={12} color={colors.textMuted} />}
            selected={editingDate}
            onPress={() => setEditingDate((v) => !v)}
          />
          {p.priority === 'high' && <Chip label="Prioritaire" onPress={() => onChange({ ...p, priority: 'medium' })} />}
          {objective && (
            <Chip
              label={objective.title}
              accessibilityLabel={`Rattachée à ${objective.title}, toucher pour détacher`}
              icon={<Ionicons name="flag-outline" size={12} color={colors.textMuted} />}
              onPress={() => onChange({ ...p, objective_id: null })}
            />
          )}
        </View>
        {editingDate && (
          <View style={styles.chips}>
            {quickDateOptions(timeZone, p.due_date, undefined, { onlyAfterCurrent: false }).map((o) => (
              <Chip
                key={o.key}
                label={o.label}
                onPress={() => {
                  onChange({ ...p, due_date: o.date.toISOString() });
                  setEditingDate(false);
                }}
              />
            ))}
            {p.due_date && (
              <Chip
                label="Retirer la date"
                onPress={() => {
                  onChange({ ...p, due_date: null });
                  setEditingDate(false);
                }}
              />
            )}
            <Text variant="caption" tone="subtle">
              L’heure exacte se règle après l’ajout.
            </Text>
          </View>
        )}
      </View>
      <IconButton icon="close" size={18} label={`Retirer : ${p.title}`} onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingLeft: space.lg, paddingRight: space.sm, paddingVertical: space.md },
  body: { flex: 1, gap: space.sm, paddingTop: 0 },
  title: { padding: 0, marginTop: -1 },
  noOutline: { outlineStyle: 'none' } as object,
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.xs + 2 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  dup: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
});
