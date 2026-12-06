import { Fragment, useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { CloseButton } from '@/components/layout/CloseButton';
import { Screen, Section, Separator, Text } from '@/components/ui';
import { filterByWorkspace, useData } from '@/features/data/DataProvider';
import { ScopeGlow } from '@/features/data/ScopeGlow';
import { WorkspaceSwitch } from '@/features/data/WorkspaceSwitch';
import { groupByDue } from '@/features/tasks/sort';
import { TaskRow } from '@/features/tasks/TaskRow';
import { dueBucketLabels } from '@/lib/dates';

/** Toutes les tâches ouvertes, groupées par échéance. Aujourd'hui ne garde que l'essentiel. */
export default function TachesScreen() {
  const { tasks, filter, timeZone } = useData();
  const wide = useWindowDimensions().width >= 1024;
  const visible = useMemo(() => filterByWorkspace(tasks, filter), [tasks, filter]);
  const groups = useMemo(() => groupByDue(visible, timeZone), [visible, timeZone]);

  return (
    <Screen title="Toutes les tâches" subtitle={`${visible.length} ouverte${visible.length > 1 ? 's' : ''}, de la plus en retard à celles sans date.`} backdrop={<ScopeGlow />} headerRight={<CloseButton />}>
      {!wide && <WorkspaceSwitch />}
      {groups.length === 0 ? (
        <Text tone="muted">Aucune tâche ouverte dans cet espace.</Text>
      ) : (
        groups.map((g) => (
          <Section key={g.bucket} title={`${dueBucketLabels[g.bucket]} · ${g.tasks.length}`}>
            {g.tasks.map((t, i) => (
              <Fragment key={t.id}>
                {i > 0 && <Separator />}
                <TaskRow task={t} showWorkspace={filter === 'all'} />
              </Fragment>
            ))}
          </Section>
        ))
      )}
    </Screen>
  );
}
