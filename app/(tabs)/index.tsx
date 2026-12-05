import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PhaseNote } from '@/components/layout/PhaseNote';
import { SettingsButton } from '@/components/layout/SettingsButton';
import { Button, Card, EmptyState, PillGroup, Screen, Text } from '@/components/ui';
import { formatLongDay } from '@/lib/dates';
import { space, useTheme } from '@/theme';

const FILTERS = [
  { value: 'all', label: 'Tout' },
  { value: 'pro', label: 'Pro' },
  { value: 'perso', label: 'Perso' },
  { value: 'partage', label: 'Partagé' },
] as const;

type Filter = (typeof FILTERS)[number]['value'];

export default function CockpitScreen() {
  const { colors } = useTheme();
  const [filter, setFilter] = useState<Filter>('all');
  const today = formatLongDay(new Date(), 'Europe/Paris');

  return (
    <Screen title="Cockpit" subtitle={today.charAt(0).toUpperCase() + today.slice(1)} headerRight={<SettingsButton />}>
      <PillGroup options={FILTERS} value={filter} onChange={setFilter} />

      <Card title="Objectifs" subtitle="Progression et rythme de chaque objectif actif">
        <EmptyState
          bare
          icon={<Ionicons name="flag-outline" size={22} color={colors.textMuted} />}
          title="Aucun objectif pour l’instant"
          description="Un objectif chiffré (ex. 20 prospects d’ici fin janvier) te dira si tu es en avance ou en retard."
        />
      </Card>

      <Card title="Priorités du jour" subtitle="3 à 5 tâches, les retards d’abord">
        <EmptyState
          bare
          icon={<Ionicons name="checkmark-done-outline" size={22} color={colors.textMuted} />}
          title="Rien de prévu"
          description="Note ce que tu as en tête, l’IA en fera des tâches datées."
          action={
            <View style={styles.cta}>
              <Button label="Faire une capture" size="md" fullWidth={false} onPress={() => router.push('/capture')} />
            </View>
          }
        />
      </Card>

      <PhaseNote phase={2} text="Objectifs, rythme et priorités du jour." />
    </Screen>
  );
}

const styles = StyleSheet.create({
  cta: { marginTop: space.sm },
});
