import { Segmented } from '@/components/ui';

import { useData, type WorkspaceFilter } from './DataProvider';

const OPTIONS: readonly { value: WorkspaceFilter; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'pro', label: 'Pro' },
  { value: 'perso', label: 'Perso' },
  { value: 'partage', label: 'Partagé' },
];

/** Switch Pro / Perso / Partagé, partagé entre Aujourd'hui et Résumé (et mémorisé). */
export function WorkspaceSwitch() {
  const { filter, setFilter } = useData();
  return <Segmented options={OPTIONS} value={filter} onChange={setFilter} accessibilityLabel="Espace affiché" />;
}
