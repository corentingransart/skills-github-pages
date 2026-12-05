import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';

import { PhaseNote } from '@/components/layout/PhaseNote';
import { Card, EmptyState, PillGroup, Screen } from '@/components/ui';
import { useTheme } from '@/theme';

const PERIODS = [
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
  { value: 'quarter', label: 'Trimestre' },
] as const;

type Period = (typeof PERIODS)[number]['value'];

export default function ResumeScreen() {
  const { colors } = useTheme();
  const [period, setPeriod] = useState<Period>('week');

  return (
    <Screen title="Résumé" subtitle="Où tu en es, en chiffres.">
      <PillGroup options={PERIODS} value={period} onChange={setPeriod} />
      <Card>
        <EmptyState
          bare
          icon={<Ionicons name="bar-chart-outline" size={22} color={colors.textMuted} />}
          title="Pas encore assez de données"
          description="Les graphiques apparaissent à partir de 5 tâches terminées : tâches faites, deadlines tenues, répartition Pro / Perso / Partagé, heatmap."
        />
      </Card>
      <PhaseNote phase={2} text="Graphiques automatiques à partir de get_summary." />
    </Screen>
  );
}
