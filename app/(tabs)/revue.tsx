import Ionicons from '@expo/vector-icons/Ionicons';

import { PhaseNote } from '@/components/layout/PhaseNote';
import { Card, EmptyState, Screen } from '@/components/ui';
import { useTheme } from '@/theme';

export default function RevueScreen() {
  const { colors } = useTheme();
  return (
    <Screen title="Revue" subtitle="Le tri de la semaine : ce qui traîne depuis trop longtemps.">
      <Card>
        <EmptyState
          bare
          icon={<Ionicons name="hourglass-outline" size={22} color={colors.textMuted} />}
          title="Rien qui traîne"
          description="Les tâches repoussées 3 fois ou plus apparaîtront ici : replanifier, archiver ou supprimer."
        />
      </Card>
      <PhaseNote phase={2} text="Revue hebdo des tâches repoussées." />
    </Screen>
  );
}
