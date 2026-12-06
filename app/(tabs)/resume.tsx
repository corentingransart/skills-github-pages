import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { MiniBars, Ring, withAlpha } from '@/components/charts';
import { SettingsButton } from '@/components/layout/SettingsButton';
import { AnimatedNumber, FadeSwap, MetricCard, PressableScale, Screen, Segmented, Text } from '@/components/ui';
import { filterByWorkspace, useData } from '@/features/data/DataProvider';
import { ScopeGlow } from '@/features/data/ScopeGlow';
import { WorkspaceSwitch } from '@/features/data/WorkspaceSwitch';
import { todayIso } from '@/features/objectives/ObjectiveRow';
import { computePace } from '@/features/objectives/pace';
import { bestSlot, deadlineTone, learnedFacts, weeklyAverage } from '@/features/summary/insights';
import { SUMMARY_MIN_DONE, useLearning, useSummary } from '@/features/summary/useSummary';
import type { Task } from '@/features/data/types';
import { dueBucket, formatLongDay, formatWeekLabel, type Period } from '@/lib/dates';
import { radius, scopeColor, space, type, useTheme, workspaceColor, workspaceLabels, type Workspace } from '@/theme';

const PERIODS: readonly { value: Period; label: string }[] = [
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
  { value: 'quarter', label: 'Trimestre' },
];

const SPACES: Workspace[] = ['pro', 'perso', 'partage'];

/**
 * Résumé à la manière d'Apple Fitness : une carte héro (l'anneau de la période), puis une grille de cartes.
 * Chaque carte = un titre, UN chiffre clé en couleur, un mini-graphique, un chevron vers le détail.
 */
export default function ResumeScreen() {
  const { colors } = useTheme();
  const wide = useWindowDimensions().width >= 1024;
  const { filter, objectives, timeZone, tasks } = useData();
  const [period, setPeriod] = useState<Period>('week');
  const workspace = filter === 'all' ? null : filter;
  const { summary, range, weeks, recentDone, loading, error } = useSummary(period, workspace);
  const tint = scopeColor(colors, filter);
  const day = formatLongDay(new Date(), timeZone);

  const visibleObjectives = filterByWorkspace(objectives, filter);
  const today = todayIso(timeZone);
  const paces = visibleObjectives.map((o) => ({ o, pace: computePace(o, today) }));
  const behind = paces.filter((p) => p.pace.status === 'behind');
  const openTasks = filterByWorkspace(tasks, filter);
  const lingering = openTasks.filter((t) => t.postpone_count >= 3);
  // Ce qui est capturé mais pas encore fait : sans cette carte, une tâche ajoutée semble « disparaître » du Résumé.
  const openCard = <OpenCard tasks={openTasks} timeZone={timeZone} scope={filter} />;

  return (
    <Screen
      eyebrow={`${day.charAt(0).toUpperCase() + day.slice(1)}${workspace ? ` · ${workspaceLabels[workspace]}` : ''}`}
      title="Résumé"
      headerRight={wide ? undefined : <SettingsButton />}
      backdrop={<ScopeGlow />}
    >
      <View style={styles.controls}>
        {/* Sur ordinateur, le filtre d'espace est dans la barre latérale. */}
        {!wide && <WorkspaceSwitch />}
        <Segmented options={PERIODS} value={period} onChange={setPeriod} accessibilityLabel="Période" />
      </View>

      {error && (
        <Text variant="callout" tone="danger">
          {error}
        </Text>
      )}

      <FadeSwap swapKey={`${filter}-${period}`}>
      {!summary ? (
        <ActivityIndicator color={colors.textSubtle} style={styles.loader} />
      ) : recentDone < SUMMARY_MIN_DONE ? (
        <EmptySummary
          done={recentDone}
          periodDone={summary.done_count}
          prevDone={summary.done_prev_count}
          label={range.label}
          versus={range.previousLabel}
          scope={filter}
          open={openTasks.length}
          loading={loading}
          openCard={openCard}
        />
      ) : (
        <View style={[styles.blocks, loading && { opacity: 0.6 }]}>
          <HeroCard
            done={summary.done_count}
            prev={summary.done_prev_count}
            label={range.label}
            versus={range.previousLabel}
            split={summary.split}
            scope={filter}
          />

          {openCard}

          {period === 'week' && <RecapCard />}

          <View style={styles.grid}>
            <RhythmCard counts={weeks.map((w) => w.count)} firstWeek={weeks[0]?.week} color={tint} period={period} />
            <DeadlinesCard kept={summary.deadlines.kept} total={summary.deadlines.total} label={range.label} period={period} />
            <MetricCard
              title="Objectifs"
              caption={visibleObjectives.length === 0 ? 'Aucun objectif' : behind.length === 0 ? 'Tous dans les temps' : `${behind.length} en retard`}
              value={visibleObjectives.length === 0 ? '—' : `${visibleObjectives.length - behind.length}/${visibleObjectives.length}`}
              unit={visibleObjectives.length ? 'ok' : undefined}
              color={visibleObjectives.length === 0 ? colors.textMuted : behind.length ? colors.danger : colors.success}
              onPress={() => router.push({ pathname: '/stats/[metric]', params: { metric: 'objectifs', period } })}
            >
              <View style={styles.objectiveBars}>
                {paces.slice(0, 3).map(({ o, pace }) => (
                  <View key={o.id} style={[styles.objTrack, { backgroundColor: withAlpha(workspaceColor(colors, o.workspace), 0.18) }]}>
                    <View
                      style={{ width: `${Math.round(Math.min(1, pace.ratio) * 100)}%`, backgroundColor: workspaceColor(colors, o.workspace), borderRadius: 4 }}
                    />
                  </View>
                ))}
              </View>
            </MetricCard>
            <MomentCard heatmap={summary.heatmap} color={tint} period={period} />
            {!workspace && <SplitCard split={summary.split} period={period} />}
            <MetricCard
              title="À trancher"
              caption="Repoussées 3× ou +"
              value={String(lingering.length)}
              unit={lingering.length > 1 ? 'tâches' : 'tâche'}
              color={lingering.length ? colors.danger : colors.success}
              footer={lingering[0] ? lingering[0].title : 'Rien ne traîne. Bravo.'}
              onPress={() => router.navigate('/revue')}
            />
          </View>

          <LearnedCard heatmap={summary.heatmap} weeklyCounts={weeks.map((w) => w.count)} paces={paces} />
        </View>
      )}
      </FadeSwap>
    </Screen>
  );
}

/** Carte héro : l'anneau de la période, découpé par espace, rempli par rapport à la période précédente. */
function HeroCard({
  done,
  prev,
  label,
  versus,
  split,
  scope,
}: {
  done: number;
  prev: number;
  label: string;
  versus: string;
  split: Partial<Record<Workspace, number>>;
  scope: Workspace | 'all';
}) {
  const { colors } = useTheme();
  const tint = scopeColor(colors, scope);
  const target = Math.max(1, prev);
  const diff = done - prev;
  const segments = scope === 'all' ? SPACES.map((w) => ({ value: split[w] ?? 0, color: workspaceColor(colors, w) })) : undefined;
  return (
    <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[type.headline, { color: colors.text }]}>Tâches terminées</Text>
      <View style={styles.heroBody}>
        <Ring
          progress={done / target}
          color={scope === 'all' ? undefined : tint}
          segments={segments}
          trackColor={withAlpha(tint, 0.16)}
          size={132}
          stroke={18}
          accessibilityLabel={`${done} tâches terminées, ${prev} ${versus}`}
        />
        <View style={styles.heroText}>
          <Text variant="callout" tone="muted">
            {label}
          </Text>
          <View style={styles.heroNumber}>
            <AnimatedNumber value={done} style={[type.number, { color: tint }]} />
            <Text style={[styles.heroOf, { color: tint }]}>/{prev}</Text>
          </View>
          <Text variant="caption" tone="subtle">
            <Text variant="caption" style={{ color: diff > 0 ? colors.success : diff < 0 ? colors.danger : colors.textMuted, fontFamily: 'Inter_600SemiBold' }}>
              {diff > 0 ? `+${diff}` : diff < 0 ? `−${-diff}` : '='}
            </Text>{' '}
            vs {versus}
          </Text>
        </View>
      </View>
      {scope === 'all' && (
        <View style={styles.legend}>
          {SPACES.map((w) => (
            <View key={w} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: workspaceColor(colors, w) }]} />
              <Text variant="caption" tone="muted">
                {workspaceLabels[w]}
              </Text>
              <Text variant="caption" style={{ color: workspaceColor(colors, w), fontFamily: 'Inter_600SemiBold' }}>
                {split[w] ?? 0}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function RecapCard() {
  const { colors } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="Récap de la semaine"
      onPress={() => router.push('/recap')}
      style={[styles.recap, { backgroundColor: colors.accentSoft, borderColor: withAlpha(colors.accent, 0.35) }]}
    >
      <View style={[styles.recapIcon, { backgroundColor: colors.accent }]}>
        <Ionicons name="sparkles" size={16} color={colors.onAccent} />
      </View>
      <View style={styles.flex}>
        <Text variant="calloutStrong">Récap de la semaine</Text>
        <Text variant="caption" tone="muted">
          Ton bilan en 30 secondes, et quoi changer la semaine prochaine.
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </PressableScale>
  );
}

function RhythmCard({ counts, firstWeek, color, period }: { counts: number[]; firstWeek?: string; color: string; period: Period }) {
  const avg = weeklyAverage(counts);
  return (
    <MetricCard
      title="Rythme"
      caption="Moyenne par semaine"
      value={avg ? (Math.round(avg * 10) / 10).toLocaleString('fr-FR') : '—'}
      unit="tâches"
      color={color}
      onPress={() => router.push({ pathname: '/stats/[metric]', params: { metric: 'rythme', period } })}
    >
      <MiniBars values={counts} color={color} labels={[firstWeek ? formatWeekLabel(firstWeek) : '', 'cette sem.']} />
    </MetricCard>
  );
}

function DeadlinesCard({ kept, total, label, period }: { kept: number; total: number; label: string; period: Period }) {
  const { colors } = useTheme();
  const tone = deadlineTone(kept, total);
  const color = { success: colors.success, warning: colors.warning, danger: colors.danger, none: colors.textMuted }[tone];
  return (
    <MetricCard
      title="Échéances"
      caption={`Tenues · ${label.toLowerCase()}`}
      value={total ? `${Math.round((kept / total) * 100)}` : '—'}
      unit={total ? '%' : undefined}
      color={color}
      footer={total ? `${kept} sur ${total} terminées à temps` : 'Aucune échéance passée'}
      onPress={() => router.push({ pathname: '/stats/[metric]', params: { metric: 'echeances', period } })}
    >
      <Ring progress={total ? kept / total : 0} color={color} size={44} stroke={7} />
    </MetricCard>
  );
}

function MomentCard({ heatmap, color, period }: { heatmap: { dow: number; slot: number; count: number }[]; color: string; period: Period }) {
  const best = bestSlot(heatmap);
  const { colors } = useTheme();
  const max = Math.max(1, ...heatmap.map((c) => c.count));
  return (
    <MetricCard
      title="Moment fort"
      caption="Sur 4 semaines"
      value={best ? best.day.charAt(0).toUpperCase() + best.day.slice(1) : '—'}
      color={color}
      footer={best ? best.range : 'Pas encore assez de données'}
      onPress={() => router.push({ pathname: '/stats/[metric]', params: { metric: 'moment', period } })}
    >
      {/* Mini-carte de chaleur : 7 jours × 6 créneaux. */}
      <View style={styles.miniHeat}>
        {[1, 2, 3, 4, 5, 6, 7].map((d) => (
          <View key={d} style={styles.miniHeatCol}>
            {[2, 3, 4, 5, 6, 7].map((s) => {
              const n = heatmap.find((c) => c.dow === d && c.slot === s)?.count ?? 0;
              return <View key={s} style={[styles.miniHeatCell, { backgroundColor: n ? withAlpha(color, 0.25 + 0.75 * (n / max)) : colors.neutralSoft }]} />;
            })}
          </View>
        ))}
      </View>
    </MetricCard>
  );
}

function SplitCard({ split, period }: { split: Partial<Record<Workspace, number>>; period: Period }) {
  const { colors } = useTheme();
  const total = SPACES.reduce((n, w) => n + (split[w] ?? 0), 0);
  const top = [...SPACES].sort((a, b) => (split[b] ?? 0) - (split[a] ?? 0))[0] ?? 'pro';
  return (
    <MetricCard
      title="Répartition"
      caption={total ? `Surtout ${workspaceLabels[top]}` : 'Rien de terminé'}
      value={total ? `${Math.round(((split[top] ?? 0) / total) * 100)}` : '—'}
      unit={total ? `% ${workspaceLabels[top]}` : undefined}
      color={workspaceColor(colors, top)}
      onPress={() => router.push({ pathname: '/stats/[metric]', params: { metric: 'repartition', period } })}
    >
      <View style={styles.splitBar}>
        {SPACES.map((w) => (split[w] ? <View key={w} style={{ flex: split[w], backgroundColor: workspaceColor(colors, w) }} /> : null))}
      </View>
    </MetricCard>
  );
}

/** La « tirelire » : ce que Fokaly sait de toi, qui s'affine à chaque note et chaque tâche bouclée. */
function LearnedCard({
  heatmap,
  weeklyCounts,
  paces,
}: {
  heatmap: { dow: number; slot: number; count: number }[];
  weeklyCounts: number[];
  paces: { o: { title: string; unit: string }; pace: { currentPerWeek: number; neededPerWeek: number | null } }[];
}) {
  const { colors } = useTheme();
  const { filter, timeZone } = useData();
  const learning = useLearning();
  if (!learning) return null;
  const { facts, footer } = learnedFacts({
    ...learning,
    heatmap,
    weeklyCounts,
    objectives: paces.map(({ o, pace }) => ({ title: o.title, unit: o.unit, currentPerWeek: pace.currentPerWeek, neededPerWeek: pace.neededPerWeek })),
    allSpaces: filter === 'all',
    timeZone,
  });
  if (facts.length === 0) return null;
  return (
    <View style={[styles.learned, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.learnedHead}>
        <Ionicons name="bulb-outline" size={18} color={colors.textMuted} />
        <Text style={[type.headline, { color: colors.text }]}>Ce que Fokaly a appris sur toi</Text>
      </View>
      {facts.map((f) => (
        <View key={f.label} style={styles.fact}>
          <Text variant="caption" tone="subtle">
            {f.label}
          </Text>
          <Text variant="calloutStrong">{f.value}</Text>
        </View>
      ))}
      <Text variant="caption" tone="muted">
        {footer}
      </Text>
    </View>
  );
}

/**
 * Pas encore assez de données pour des graphiques : on montre quand même les vrais chiffres de la période
 * et de l'espace choisis (sinon, changer de période ou d'espace ne change rien à l'écran).
 */
function EmptySummary({
  done,
  periodDone,
  prevDone,
  label,
  versus,
  scope,
  open,
  loading,
  openCard,
}: {
  done: number;
  periodDone: number;
  prevDone: number;
  label: string;
  versus: string;
  scope: Workspace | 'all';
  open: number;
  loading: boolean;
  openCard: ReactNode;
}) {
  const { colors } = useTheme();
  const tint = scopeColor(colors, scope);
  const where = scope === 'all' ? 'dans tous tes espaces' : `côté ${workspaceLabels[scope]}`;
  return (
    <View style={styles.blocks}>
    <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: withAlpha(tint, 0.35), opacity: loading ? 0.6 : 1 }]}>
      <Text variant="callout" tone="muted">
        {label} · {scope === 'all' ? 'Tous les espaces' : workspaceLabels[scope]}
      </Text>
      <View style={styles.heroNumber}>
        <AnimatedNumber value={periodDone} style={[type.number, { color: tint }]} />
        <Text style={[styles.heroOf, { color: tint }]}>{` terminée${periodDone > 1 ? 's' : ''}`}</Text>
      </View>
      <Text variant="caption" tone="subtle">
        vs {prevDone} {versus} · {open} tâche{open > 1 ? 's' : ''} ouverte{open > 1 ? 's' : ''} {where}
      </Text>
    </View>
    {openCard}
    <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Ring progress={done / SUMMARY_MIN_DONE} color={tint} trackColor={withAlpha(tint, 0.16)} size={96} stroke={12}>
        <Text variant="headline">
          {done}/{SUMMARY_MIN_DONE}
        </Text>
      </Ring>
      <Text variant="headline" style={styles.center}>
        Fokaly se cale sur ton rythme
      </Text>
      <Text tone="muted" style={styles.center}>
        Encore {SUMMARY_MIN_DONE - done} tâche{SUMMARY_MIN_DONE - done > 1 ? 's' : ''} bouclée{SUMMARY_MIN_DONE - done > 1 ? 's' : ''} {where} (sur 8 semaines) et tu
        verras ici ton rythme, tes échéances tenues{scope === 'all' ? ', où passe ton énergie (Pro, Perso, Partagé)' : ''} et ton meilleur moment de la semaine.
      </Text>
      <Pressable accessibilityRole="button" onPress={() => router.navigate('/capture')} hitSlop={8}>
        {({ pressed }) => (
          <Text variant="calloutStrong" style={{ opacity: pressed ? 0.6 : 1 }}>
            Faire une capture →
          </Text>
        )}
      </Pressable>
    </View>
    </View>
  );
}

/** Tâches ouvertes de l'espace : en retard, cette semaine, plus tard, sans date. Toucher ouvre la liste complète. */
function OpenCard({ tasks, timeZone, scope }: { tasks: Task[]; timeZone: string; scope: Workspace | 'all' }) {
  const { colors } = useTheme();
  const counts = { overdue: 0, soon: 0, later: 0, none: 0 };
  for (const t of tasks) {
    const b = dueBucket(t.due_date, timeZone);
    if (b === 'overdue') counts.overdue++;
    else if (b === 'today' || b === 'tomorrow' || b === 'week') counts.soon++;
    else if (b === 'later') counts.later++;
    else counts.none++;
  }
  const items: { key: keyof typeof counts; label: string; color: string }[] = [
    { key: 'overdue', label: 'en retard', color: colors.danger },
    // Pas d'ambre ici en vue « Tout » : il est déjà sur la carte héro et le récap.
    { key: 'soon', label: 'cette semaine', color: scope === 'all' ? colors.text : scopeColor(colors, scope) },
    { key: 'later', label: 'plus tard', color: colors.textMuted },
    { key: 'none', label: 'sans date', color: colors.textSubtle },
  ];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`En cours : ${tasks.length} tâches ouvertes. Voir toutes les tâches.`}
      onPress={() => router.navigate('/taches')}
      scale={0.99}
      style={[styles.open, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.openHead}>
        <Text variant="calloutStrong">En cours</Text>
        <Text variant="caption" tone="subtle">
          {tasks.length === 0 ? 'Rien d’ouvert' : `${tasks.length} ouverte${tasks.length > 1 ? 's' : ''}`} ›
        </Text>
      </View>
      {tasks.length === 0 ? (
        <Text variant="caption" tone="muted">
          Tout ce que tu captures et qui n’est pas encore fait s’affiche ici. Une fois cochée, une tâche compte dans les chiffres ci-dessus.
        </Text>
      ) : (
        <>
          <View style={styles.openBar}>
            {items.map((i) =>
              counts[i.key] > 0 ? <View key={i.key} style={{ flex: counts[i.key], backgroundColor: i.color, borderRadius: 3 }} /> : null,
            )}
          </View>
          <View style={styles.legend}>
            {items.map((i) =>
              counts[i.key] > 0 ? (
                <View key={i.key} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: i.color }]} />
                  <Text variant="caption" tone="muted">
                    {counts[i.key]} {i.label}
                  </Text>
                </View>
              ) : null,
            )}
          </View>
        </>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  open: { borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: space.md },
  openHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  openBar: { flexDirection: 'row', height: 8, gap: 2 },
  controls: { gap: space.md },
  loader: { marginTop: space.xxl },
  blocks: { gap: space.md },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  learned: { borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: space.md },
  learnedHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  fact: { gap: 2 },
  hero: { borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: space.md },
  heroBody: { flexDirection: 'row', alignItems: 'center', gap: space.xl },
  heroText: { flex: 1, gap: 2 },
  heroNumber: { flexDirection: 'row', alignItems: 'baseline' },
  heroOf: { fontFamily: 'Inter_600SemiBold', fontSize: 22, letterSpacing: -0.5 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  recap: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, paddingRight: space.lg, borderRadius: radius.lg, borderWidth: 1 },
  recapIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  objectiveBars: { gap: 6 },
  objTrack: { height: 8, borderRadius: 4, flexDirection: 'row', overflow: 'hidden' },
  miniHeat: { flexDirection: 'row', gap: 3 },
  miniHeatCol: { flex: 1, gap: 3 },
  miniHeatCell: { height: 7, borderRadius: 2 },
  splitBar: { flexDirection: 'row', height: 10, borderRadius: radius.pill, overflow: 'hidden', gap: 2 },
  empty: { borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, padding: space.xl, gap: space.md, alignItems: 'center' },
});
