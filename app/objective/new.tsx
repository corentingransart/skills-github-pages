import { router } from 'expo-router';

import { Screen } from '@/components/ui';
import { useData } from '@/features/data/DataProvider';
import { ObjectiveForm } from '@/features/objectives/ObjectiveForm';

export default function NewObjectiveScreen() {
  const { timeZone, createObjective, showToast, filter } = useData();
  return (
    <Screen edges={[]}>
      <ObjectiveForm
        timeZone={timeZone}
        // Valeur pré-remplie : l'espace affiché au moment où on crée l'objectif.
        initial={filter === 'all' ? undefined : { workspace: filter }}
        submitLabel="Créer l’objectif"
        onSubmit={async (input) => {
          await createObjective(input);
          showToast('Objectif créé. Fokaly y rattachera les tâches qui le font avancer.');
          router.back();
        }}
      />
    </Screen>
  );
}
