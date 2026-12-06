import { Screen } from '@/components/ui';
import { NotesSection } from '@/features/capture/NotesSection';

/** Toutes les notes capturées, cherchables : ouvert depuis Capture et le Planning. */
export default function NotesScreen() {
  return (
    <Screen edges={[]} title="Tes notes" subtitle="Tout ce que tu as noté, même sans tâche. Touche une note pour la lire en entier.">
      <NotesSection limit={500} title={false} />
    </Screen>
  );
}
