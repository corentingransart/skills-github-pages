import { router } from 'expo-router';
import { Fragment, useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { SettingsButton } from '@/components/layout/SettingsButton';
import { Section, Separator, Text } from '@/components/ui';
import { filterByWorkspace, useData } from '@/features/data/DataProvider';
import { WorkspaceSwitch } from '@/features/data/WorkspaceSwitch';
import { ObjectiveRow } from '@/features/objectives/ObjectiveRow';
import { groupByDue, todayPriorities } from '@/features/tasks/sort';
import { TaskRow } from '@/features/tasks/TaskRow';
import { dueBucketLabels, formatLongDay } from '@/lib/dates';
import { Screen } from '@/components/ui/Screen';
import { space, useTheme } from '@/theme';

export default function TodayScreen() {
  const { colors } = useTheme();
  const { tasks, objectives, timeZone, filter, ready, error } = useData();
  const day = formatLongDay(new Date(), timeZone);

  const visible = useMemo(() => filterByWorkspace(tasks, filter), [tasks, filter]);
  const priorities = useMemo(() => todayPriorities(visible, timeZone), [visible, timeZone]);
  const rest = useMemo(() => {
    const ids = new Set(priorities.map((t) => t.id));
    return groupByDue(visible.filter((t) => !ids.has(t.id)), timeZone);
  }, [visible, priorities, timeZone]);
  const visibleObjectives = filterByWorkspace(objectives, filter);
  const showWorkspace = filter === 'all';

  return (
    <Screen eyebrow={day.charAt(0).toUpperCase() + day.slice(1)} title="Aujourd'hui" headerRight={<SettingsButton />}>
      <WorkspaceSwitch />

      {!ready ? (
        <ActivityIndicator color={colors.textSubtle} style={styles.loader} />
      ) : (
        <>
          {error && (
            <Text variant="callout" tone="danger">
              {error}
            </Text>
          )}

          <Section title="Priorités" actionLabel="+ Capturer" onAction={() => router.push('/capture')}>
            {priorities.length === 0 ? (
              <EmptyRow
                text={tasks.length === 0 ? 'Rien de prévu. Note ce que tu as en tête, l’IA en fera des tâches.' : 'Rien dans cet espace.'}
                cta={tasks.length === 0 ? 'Faire une capture' : undefined}
                onPress={() => router.push('/capture')}
              />
            ) : (
              priorities.map((t, i) => (
                <Fragment key={t.id}>
                  {i > 0 && <Separator />}
                  <TaskRow task={t} focus={i === 0} showWorkspace={showWorkspace} />
                </Fragment>
              ))
            )}
          </Section>

          <Section title="Objectifs" actionLabel="+ Objectif" onAction={() => router.push('/objective/new')}>
            {visibleObjectives.length === 0 ? (
              <EmptyRow
                text="Un objectif chiffré (ex. 20 rendez-vous prospects d’ici fin janvier) te dit si tu es en avance ou en retard."
                cta="Créer un objectif"
                onPress={() => router.push('/objective/new')}
              />
            ) : (
              visibleObjectives.map((o, i) => (
                <Fragment key={o.id}>
                  {i > 0 && <Separator inset={space.lg} />}
                  <ObjectiveRow objective={o} timeZone={timeZone} />
                </Fragment>
              ))
            )}
          </Section>

          {rest.map((g) => (
            <Section key={g.bucket} title={`${dueBucketLabels[g.bucket]} · ${g.tasks.length}`}>
              {g.tasks.map((t, i) => (
                <Fragment key={t.id}>
                  {i > 0 && <Separator />}
                  <TaskRow task={t} showWorkspace={showWorkspace} />
                </Fragment>
              ))}
            </Section>
          ))}
        </>
      )}
    </Screen>
  );
}

function EmptyRow({ text, cta, onPress }: { text: string; cta?: string; onPress: () => void }) {
  return (
    <View style={styles.empty}>
      <Text variant="callout" tone="muted">
        {text}
      </Text>
      {cta && (
        <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8}>
          {({ pressed }) => (
            <Text variant="calloutStrong" style={{ opacity: pressed ? 0.6 : 1 }}>
              {cta} →
            </Text>
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: space.xxl },
  empty: { padding: space.lg, gap: space.sm },
});
