import { Stack, useLocalSearchParams } from 'expo-router';
import { Fragment, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { DeadlineDonut, Heatmap, SplitBar, WeeklyBars } from '@/components/charts';
import { Screen, Section, Segmented, Separator, Text } from '@/components/ui';
import { filterByWorkspace, useData } from '@/features/data/DataProvider';
import { ObjectiveRow } from '@/features/objectives/ObjectiveRow';
import { bestSlot, deadlineTone } from '@/features/summary/insights';
import { useSummary } from '@/features/summary/useSummary';
import type { Period } from '@/lib/dates';
import { scopeColor, scopeInk, space, useTheme, workspaceLabels } from '@/theme';

type Metric = 'rythme' | 'echeances' | 'objectifs' | 'moment' | 'repartition';

const TITLES: Record<Metric, string> = {
  rythme: 'Rythme',
  echeances: 'Échéances tenues',
  objectifs: 'Objectifs et rythme',
  moment: 'Moment fort',
  repartition: 'Répartition',
};

const HELP: Record<Metric, string> = {
  rythme: 'Tâches terminées chaque semaine (du lundi au dimanche). La barre pleine est la semaine en cours.',
  echeances: 'Parmi les tâches dont l’échéance est passée sur la période : combien ont été terminées à temps.',
  objectifs: 'La barre montre où tu en es ; le petit trait, où tu devrais en être aujourd’hui pour finir à l’échéance.',
  moment: 'Quand tu termines tes tâches, par jour et par créneau de 3 heures, sur les 4 dernières semaines. Plus c’est foncé, plus tu avances.',
  repartition: 'Part de chaque espace dans les tâches terminées sur la période.',
};

const PERIODS: readonly { value: Period; label: string }[] = [
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
  { value: 'quarter', label: 'Trimestre' },
];

/** Détail d'une carte du Résumé : le graphique en grand, et comment le lire. */
export default function StatDetail() {
  const params = useLocalSearchParams<{ metric: string; period?: string }>();
  const metric = (Object.keys(TITLES).includes(params.metric) ? params.metric : 'rythme') as Metric;
  const [period, setPeriod] = useState<Period>(params.period === 'month' || params.period === 'quarter' ? params.period : 'week');
  const { colors } = useTheme();
  const { filter, objectives, timeZone } = useData();
  const workspace = filter === 'all' ? null : filter;
  const { summary, range, weeks } = useSummary(period, workspace);
  const tint = scopeColor(colors, filter);
  const scope = workspace ? ` · ${workspaceLabels[workspace]}` : '';

  let body: ReactNode = null;
  if (summary) {
    if (metric === 'rythme') body = <WeeklyBars weeks={weeks} height={200} color={tint} />;
    if (metric === 'echeances') {
      const tone = deadlineTone(summary.deadlines.kept, summary.deadlines.total);
      const color = { success: colors.success, warning: colors.warning, danger: colors.danger, none: colors.textMuted }[tone];
      body = (
        <View style={styles.row}>
          <DeadlineDonut kept={summary.deadlines.kept} total={summary.deadlines.total} size={120} color={color} />
          <Text tone="muted" style={styles.flex}>
            {summary.deadlines.total === 0
              ? 'Aucune échéance passée sur la période.'
              : `${summary.deadlines.kept} sur ${summary.deadlines.total} terminées à temps · ${range.label.toLowerCase()}.`}
          </Text>
        </View>
      );
    }
    if (metric === 'moment') {
      const best = bestSlot(summary.heatmap);
      body = (
        <View style={styles.gap}>
          {best && (
            <Text variant="headline" style={{ color: scopeInk(colors, filter) }}>
              Le {best.day}, {best.range}
            </Text>
          )}
          <Heatmap cells={summary.heatmap} color={tint} />
        </View>
      );
    }
    if (metric === 'repartition') body = <SplitBar split={summary.split} />;
  }

  const visibleObjectives = filterByWorkspace(objectives, filter);

  return (
    <>
      <Stack.Screen options={{ title: TITLES[metric] }} />
      <Screen edges={[]} title={`${TITLES[metric]}${scope}`} subtitle={HELP[metric]}>
        {metric !== 'objectifs' && metric !== 'rythme' && metric !== 'moment' && (
          <Segmented options={PERIODS} value={period} onChange={setPeriod} accessibilityLabel="Période" />
        )}
        {metric === 'objectifs' ? (
          visibleObjectives.length === 0 ? (
            <Text tone="muted">Aucun objectif dans cet espace.</Text>
          ) : (
            <Section>
              {visibleObjectives.map((o, i) => (
                <Fragment key={o.id}>
                  {i > 0 && <Separator inset={space.lg} />}
                  <ObjectiveRow objective={o} timeZone={timeZone} />
                </Fragment>
              ))}
            </Section>
          )
        ) : (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>{body}</View>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  gap: { gap: space.md },
  flex: { flex: 1 },
});
