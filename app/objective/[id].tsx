import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { PaceBar } from '@/components/charts';
import { Button, IconButton, Screen, Text } from '@/components/ui';
import { useData } from '@/features/data/DataProvider';
import { ObjectiveForm } from '@/features/objectives/ObjectiveForm';
import { todayIso } from '@/features/objectives/ObjectiveRow';
import { computePace, formatAmount, paceLabels } from '@/features/objectives/pace';
import { space, type, useTheme } from '@/theme';

export default function ObjectiveScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const { objectives, timeZone, updateObjective, showToast } = useData();
  const o = objectives.find((x) => x.id === id);

  if (!o) {
    return (
      <Screen edges={[]}>
        <Text tone="muted">Cet objectif n’existe plus.</Text>
        <Button label="Fermer" variant="secondary" size="md" onPress={() => router.back()} />
      </Screen>
    );
  }

  const pace = computePace(o, todayIso(timeZone));

  return (
    <Screen edges={[]}>
      <View style={styles.head}>
        <View style={styles.numbers}>
          <Text style={type.number}>{formatAmount(o.progress)}</Text>
          <Text tone="subtle">
            / {formatAmount(o.target_value)} {o.unit}
          </Text>
        </View>
        <PaceBar ratio={pace.ratio} expected={pace.expected} height={8} />
        <Text variant="callout" tone="muted">
          {paceLabels[pace.status]}
          {pace.expected !== null ? ` · attendu aujourd’hui : ${Math.round(pace.expected * 100)} %` : ''}
        </Text>
        {o.progress_mode === 'manual' && (
          <View style={styles.stepper}>
            <IconButton icon="remove" bordered tone="default" label="Retirer 1" onPress={() => void updateObjective(o.id, { current_value: Math.max(0, o.current_value - 1) })} />
            <Text variant="bodyStrong" style={{ color: colors.text }}>
              Mettre à jour
            </Text>
            <IconButton icon="add" bordered tone="default" label="Ajouter 1" onPress={() => void updateObjective(o.id, { current_value: o.current_value + 1 })} />
          </View>
        )}
      </View>

      <ObjectiveForm
        initial={o}
        timeZone={timeZone}
        submitLabel="Enregistrer"
        onSubmit={async (input) => {
          await updateObjective(o.id, input);
          showToast('Objectif enregistré');
          router.back();
        }}
      />
      <Button
        label="Archiver l’objectif"
        variant="ghost"
        size="md"
        onPress={() =>
          void updateObjective(o.id, { archived: true }).then(() => {
            showToast('Objectif archivé');
            router.back();
          })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm },
  numbers: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.sm },
});
