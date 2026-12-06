import { router } from 'expo-router';

import { Screen } from '@/components/ui';
import { useData } from '@/features/data/DataProvider';
import { ObjectiveForm } from '@/features/objectives/ObjectiveForm';

export default function NewObjectiveScreen() {
  const { timeZone, createObjective, showToast } = useData();
  return (
    <Screen edges={[]}>
      <ObjectiveForm
        timeZone={timeZone}
        submitLabel="Créer l’objectif"
        onSubmit={async (input) => {
          await createObjective(input);
          showToast('Objectif créé');
          router.back();
        }}
      />
    </Screen>
  );
}
