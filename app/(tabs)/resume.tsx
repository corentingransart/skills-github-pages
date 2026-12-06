import { router } from 'expo-router';
import { Fragment, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { DeadlineDonut, Heatmap, SplitBar, WeeklyBars } from '@/components/charts';
import { Screen, Section, Segmented, Separator, Text } from '@/components/ui';
import { filterByWorkspace, useData } from '@/features/data/DataProvider';
import { WorkspaceSwitch } from '@/features/data/WorkspaceSwitch';
import { ObjectiveRow } from '@/features/objectives/ObjectiveRow';
import { SUMMARY_MIN_DONE, useSummary } from '@/features/summary/useSummary';
import type { Period } from '@/lib/dates';
import { radius, space, type, useTheme, workspaceLabels } from '@/theme';

const PERIODS: readonly { value: Period; label: string }[] = [
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
  { value: 'quarter', label: 'Trimestre' },
];

export default function ResumeScreen() {
  const { colors } = useTheme();
  const wide = useWindowDimensions().width >= 1024;
  const { filter, objectives, timeZone } = useData();
  const [period, setPeriod] = useState<Period>('week');
  const workspace = filter === 'all' ? null : filter;
  const { summary, range, weeks, recentDone, loading, error } = useSummary(period, workspace);
  const visibleObjectives = filterByWorkspace(objectives, filter);
  const scope = workspace ? ` · ${workspaceLabels[workspace]}` : '';

  return (
    <Screen title="Résumé" subtitle={`Où tu en es, en chiffres${scope}.`}>
      <View style={styles.controls}>
        <Segmented options={PERIODS} value={period} onChange={setPeriod} accessibilityLabel="Période" />
        {/* Sur ordinateur, le filtre d'espace est dans la barre latérale. */}
        {!wide && <WorkspaceSwitch />}
      </View>

      {error && (
        <Text variant="callout" tone="danger">
          {error}
        </Text>
      )}

      {!summary ? (
        <ActivityIndicator color={colors.textSubtle} style={styles.loader} />
      ) : recentDone < SUMMARY_MIN_DONE ? (
        <EmptySummary done={recentDone} />
      ) : (
        <View style={[styles.blocks, loading && { opacity: 0.6 }]}>
          <View style={styles.kpis}>
            <Kpi label={`Terminées · ${range.label.toLowerCase()}`}>
              <Text style={type.number}>{summary.done_count}</Text>
              <Delta now={summary.done_count} before={summary.done_prev_count} versus={range.previousLabel} />
            </Kpi>
            <Kpi label="Échéances tenues">
              <View style={styles.donutRow}>
                <DeadlineDonut kept={summary.deadlines.kept} total={summary.deadlines.total} />
                <Text variant="caption" tone="subtle" style={styles.flex}>
                  {summary.deadlines.total === 0
                    ? 'Aucune échéance passée sur la période.'
                    : `${summary.deadlines.kept} sur ${summary.deadlines.total} terminées à temps.`}
                </Text>
              </View>
            </Kpi>
          </View>

          <Block title="8 dernières semaines">
            <WeeklyBars weeks={weeks} />
          </Block>

          {!workspace && (
            <Block title={`Répartition · ${range.label.toLowerCase()}`}>
              <SplitBar split={summary.split} />
            </Block>
          )}

          {visibleObjectives.length > 0 && (
            <Section title="Objectifs et rythme">
              {visibleObjectives.map((o, i) => (
                <Fragment key={o.id}>
                  {i > 0 && <Separator inset={space.lg} />}
                  <ObjectiveRow objective={o} timeZone={timeZone} />
                </Fragment>
              ))}
            </Section>
          )}

          <Block title="Quand tu avances · 4 semaines">
            <Heatmap cells={summary.heatmap} />
          </Block>

          {summary.top_postponed.length > 0 && (
            <Section title="Ce qui traîne">
              {summary.top_postponed.map((t, i) => (
                <Fragment key={t.id}>
                  {i > 0 && <Separator inset={space.lg} />}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push({ pathname: '/task/[id]', params: { id: t.id } })}
                    style={({ pressed }) => [styles.postponed, pressed && { backgroundColor: colors.neutralSoft }]}
                  >
                    <Text variant="callout" numberOfLines={1} style={styles.flex}>
                      {t.title}
                    </Text>
                    <Text variant="caption" tone="subtle">
                      repoussée {t.postpone_count}×
                    </Text>
                  </Pressable>
                </Fragment>
              ))}
            </Section>
          )}
        </View>
      )}
    </Screen>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Section title={title}>
      <View style={styles.blockBody}>{children}</View>
    </Section>
  );
}

function Kpi({ label, children }: { label: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.kpi, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text variant="label" tone="subtle">
        {label}
      </Text>
      {children}
    </View>
  );
}

function Delta({ now, before, versus }: { now: number; before: number; versus: string }) {
  const { colors } = useTheme();
  const diff = now - before;
  const color = diff > 0 ? colors.success : diff < 0 ? colors.danger : colors.textSubtle;
  const sign = diff > 0 ? '+' : diff < 0 ? '−' : '±';
  return (
    <Text variant="caption" tone="subtle">
      <Text variant="caption" style={{ color, fontWeight: '600' }}>
        {sign}
        {Math.abs(diff)}
      </Text>{' '}
      par rapport à {versus}
    </Text>
  );
}

function EmptySummary({ done }: { done: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text variant="headline">Encore {SUMMARY_MIN_DONE - done} tâche{SUMMARY_MIN_DONE - done > 1 ? 's' : ''} à terminer</Text>
      <Text tone="muted">
        Les graphiques apparaissent à partir de {SUMMARY_MIN_DONE} tâches terminées : rythme par semaine, échéances tenues, répartition
        Pro / Perso / Partagé, moments où tu avances le mieux.
      </Text>
      <View style={[styles.progress, { backgroundColor: colors.neutralSoft }]}>
        <View style={{ width: `${(done / SUMMARY_MIN_DONE) * 100}%`, backgroundColor: colors.text, borderRadius: radius.pill }} />
      </View>
      <Text variant="caption" tone="subtle">
        {done} / {SUMMARY_MIN_DONE}
      </Text>
      <Pressable accessibilityRole="button" onPress={() => router.navigate('/capture')} hitSlop={8}>
        {({ pressed }) => (
          <Text variant="calloutStrong" style={{ opacity: pressed ? 0.6 : 1 }}>
            Faire une capture →
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { gap: space.sm },
  loader: { marginTop: space.xxl },
  blocks: { gap: space.xl },
  kpis: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  kpi: {
    flexGrow: 1,
    flexBasis: 220,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: space.lg,
    gap: space.sm,
  },
  donutRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  flex: { flex: 1 },
  blockBody: { padding: space.lg },
  postponed: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  empty: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: space.sm },
  progress: { height: 6, borderRadius: radius.pill, flexDirection: 'row', overflow: 'hidden', marginTop: space.sm },
});
