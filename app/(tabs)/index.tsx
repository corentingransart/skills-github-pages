import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Fragment, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WeeklyBars } from '@/components/charts';
import { SettingsButton } from '@/components/layout/SettingsButton';
import { FadeSwap, Panel, PressableScale, Section, Separator, Text } from '@/components/ui';
import { QuickCapture } from '@/features/capture/QuickCapture';
import { filterByWorkspace, useData, type WorkspaceFilter } from '@/features/data/DataProvider';
import type { Objective, Task } from '@/features/data/types';
import { ScopeGlow } from '@/features/data/ScopeGlow';
import { WorkspaceSwitch } from '@/features/data/WorkspaceSwitch';
import { NewObjectiveCard, ObjectiveCard } from '@/features/objectives/ObjectiveCard';
import { todayIso } from '@/features/objectives/ObjectiveRow';
import { ObjectiveTile } from '@/features/objectives/ObjectiveTile';
import { computePace } from '@/features/objectives/pace';
import { useSummary } from '@/features/summary/useSummary';
import { DayDoneCard } from '@/features/tasks/DayDoneCard';
import { DayTimeline, UndatedList, WeekStrip } from '@/features/tasks/PlanningParts';
import { countByDay, localDay, tasksOfDay, undatedTasks, weekDays } from '@/features/tasks/planning';
import { groupByDue, isUrgent, todayPriorities } from '@/features/tasks/sort';
import { FocusCard } from '@/features/tasks/FocusCard';
import { TaskRow } from '@/features/tasks/TaskRow';
import { dueBucket, dueBucketLabels, formatLongDay } from '@/lib/dates';
import { contentMaxWidth, radius, scopeColor, space, type, useTheme, workspaceLabels } from '@/theme';

/** Au-delà, l'écran passe en grille (barre latérale + bento). */
const WIDE = 1024;
const OBJECTIVES_IN_GRID = 3;

export default function TodayScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const { tasks, objectives, timeZone, filter, ready, error, refresh, doneToday } = useData();
  const day = formatLongDay(new Date(), timeZone);

  const visible = useMemo(() => filterByWorkspace(tasks, filter), [tasks, filter]);
  // Rien d'urgent (ni en retard, ni pour aujourd'hui, ni prioritaire) : pas de « priorités » de remplissage,
  // la journée est bouclée (point d'arrêt positif, on ne pousse pas à enchaîner).
  const urgentHere = useMemo(() => visible.some((t) => isUrgent(t, timeZone)), [visible, timeZone]);
  const urgentElsewhere = filter !== 'all' && !urgentHere && tasks.some((t) => isUrgent(t, timeZone));
  const priorities = useMemo(() => (urgentHere ? todayPriorities(visible, timeZone) : []), [urgentHere, visible, timeZone]);
  const noFocus =
    tasks.length === 0 && doneToday === 0 ? <EmptyToday hasTasks={false} filter={filter} /> : urgentElsewhere ? <EmptyToday hasTasks filter={filter} /> : <DayDoneCard />;
  const rest = useMemo(() => {
    const ids = new Set(priorities.map((t) => t.id));
    return groupByDue(visible.filter((t) => !ids.has(t.id)), timeZone);
  }, [visible, priorities, timeZone]);
  const visibleObjectives = useMemo(() => byUrgency(filterByWorkspace(objectives, filter), timeZone), [objectives, filter, timeZone]);
  const overdue = visible.filter((t) => dueBucket(t.due_date, timeZone) === 'overdue').length;
  const showWorkspace = filter === 'all';

  // Planning (téléphone) : semaine affichée et jour sélectionné (aujourd'hui par défaut).
  const todayKey = localDay(new Date(), timeZone);
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState(todayKey);
  const week = useMemo(() => weekDays(new Date(), timeZone, weekOffset), [timeZone, weekOffset]);
  const counts = useMemo(() => countByDay(visible, timeZone), [visible, timeZone]);
  function shiftWeek(delta: number) {
    const next = weekOffset + delta;
    setWeekOffset(next);
    const days = weekDays(new Date(), timeZone, next);
    setSelectedDay(days.find((d) => d.isToday)?.iso ?? days[0]!.iso);
  }

  const header = (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <Text variant="calloutStrong" tone="subtle" style={wide ? type.rowMeta : undefined}>
          {day.charAt(0).toUpperCase() + day.slice(1)}
          {filter !== 'all' ? ` · ${workspaceLabels[filter]}` : ''}
        </Text>
        <Text style={[wide ? type.pageTitle : type.display, { color: colors.text }]} accessibilityRole="header">
          Planning
        </Text>
      </View>
      {wide ? (
        <View style={styles.headerStats}>
          {overdue > 0 && <Stat label={`${overdue} en retard`} tone="danger" />}
          {priorities.length > 0 && <Stat label={`${priorities.length} priorité${priorities.length > 1 ? 's' : ''} aujourd’hui`} />}
          <Stat label={`${visible.length} ouverte${visible.length > 1 ? 's' : ''}`} />
        </View>
      ) : (
        <SettingsButton />
      )}
    </View>
  );

  if (!ready) {
    return (
      <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.textSubtle} style={styles.loader} />
      </SafeAreaView>
    );
  }

  const errorLine = error ? (
    <View style={[styles.errorBox, { borderColor: colors.dangerSoft, backgroundColor: colors.dangerSoft }]}>
      <Ionicons name="cloud-offline-outline" size={18} color={colors.danger} />
      <Text variant="callout" style={[styles.flex, { color: colors.text }]}>
        {error}
      </Text>
      <Pressable accessibilityRole="button" onPress={() => void refresh()} hitSlop={8}>
        <Text variant="calloutStrong">Réessayer</Text>
      </Pressable>
    </View>
  ) : null;

  if (wide) {
    return (
      <View role="main" style={[styles.root, { backgroundColor: colors.background }]}>
        <ScopeGlow />
        <ScrollView contentContainerStyle={styles.wideScroll} keyboardShouldPersistTaps="handled">
          <View style={styles.wideColumn}>
            {header}
            {errorLine}
            <QuickCapture />
            <FadeSwap swapKey={filter} style={styles.wideColumn}>
            {priorities[0] ? <FocusCard key={priorities[0].id} task={priorities[0]} /> : noFocus}

            <View style={styles.block}>
              <View style={styles.blockHead}>
                <Text variant="label" tone="subtle">
                  Objectifs
                </Text>
                <Pressable accessibilityRole="button" onPress={() => router.push('/objective/new')} hitSlop={8}>
                  <Text variant="caption" tone="muted" style={styles.link}>
                    + Objectif
                  </Text>
                </Pressable>
              </View>
              <View style={styles.cards}>
                {visibleObjectives.slice(0, OBJECTIVES_IN_GRID).map((o) => (
                  <ObjectiveCard key={o.id} objective={o} timeZone={timeZone} />
                ))}
                {visibleObjectives.length < OBJECTIVES_IN_GRID && <NewObjectiveCard />}
              </View>
              {visibleObjectives.length > OBJECTIVES_IN_GRID && (
                <Text variant="caption" tone="subtle">
                  + {visibleObjectives.length - OBJECTIVES_IN_GRID} autre{visibleObjectives.length - OBJECTIVES_IN_GRID > 1 ? 's' : ''} objectif
                  {visibleObjectives.length - OBJECTIVES_IN_GRID > 1 ? 's' : ''} (les plus en retard sont affichés)
                </Text>
              )}
            </View>

            <View style={styles.bento}>
              <View style={styles.main}>
                {priorities.length > 0 && (
                <Panel title="Autres priorités du jour" meta={String(Math.max(0, priorities.length - 1))} flush>
                  {priorities.length <= 1 ? (
                    <EmptyLine
                      title={
                        priorities.length === 1
                          ? 'Rien d’autre d’urgent'
                          : tasks.length === 0
                            ? 'Rien de prévu aujourd’hui'
                            : `Aucune priorité côté ${filter === 'all' ? '' : workspaceLabels[filter]}`
                      }
                      text={
                        tasks.length === 0
                          ? 'Écris ce que tu as en tête dans la capture : l’IA en fait des tâches datées.'
                          : 'Choisis « Tout » dans la barre latérale pour voir les autres espaces.'
                      }
                    />
                  ) : (
                    <TaskList tasks={priorities.slice(1)} showWorkspace={showWorkspace} />
                  )}
                </Panel>
                )}
                {rest.map((g) => (
                  <Panel key={g.bucket} title={dueBucketLabels[g.bucket]} meta={String(g.tasks.length)} flush>
                    <TaskList tasks={g.tasks} showWorkspace={showWorkspace} />
                  </Panel>
                ))}
              </View>
              <View style={styles.aside}>
                <WeekPanel />
                <LingeringPanel tasks={visible} />
              </View>
            </View>
            </FadeSwap>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Téléphone : le planning. LA tâche du moment en tête (point ambre), la semaine, la frise du jour choisi,
  // puis la to-do sans date, qu'on coche ou qu'on planifie d'un geste.
  const focusTask = priorities[0];
  const withoutFocus = focusTask ? visible.filter((t) => t.id !== focusTask.id) : visible;
  const isToday = selectedDay === todayKey;
  const overdueTasks = isToday ? withoutFocus.filter((t) => dueBucket(t.due_date, timeZone) === 'overdue') : [];
  const dayTasks = tasksOfDay(withoutFocus, selectedDay, timeZone);
  const undated = undatedTasks(withoutFocus);
  const selected = week.find((d) => d.iso === selectedDay);
  const dayTitle = isToday ? 'Aujourd’hui' : selected ? capitalize(formatLongDay(selected.date, timeZone)) : 'Ce jour-là';
  const stuck = visible.filter((t) => t.postpone_count >= 3).length;
  const UNDATED_MAX = 8;
  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.background }]}>
      <ScopeGlow />
      <ScrollView contentContainerStyle={styles.narrowScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.narrowColumn}>
          {header}
          <WorkspaceSwitch />
          {errorLine}
          <FadeSwap swapKey={filter} style={styles.narrowColumn}>
            {focusTask ? <FocusCard key={focusTask.id} task={focusTask} /> : noFocus}

            <WeekStrip
              days={week}
              selected={selectedDay}
              counts={counts}
              tint={scopeColor(colors, filter)}
              onSelect={setSelectedDay}
              onShift={shiftWeek}
              title={weekTitle(weekOffset, week[0]!.date, timeZone)}
            />

            {overdueTasks.length > 0 && (
              <Section title={`En retard · ${overdueTasks.length}`}>
                <TaskList tasks={overdueTasks} showWorkspace={showWorkspace} dense={false} />
              </Section>
            )}

            <Section title={dayTitle}>
              <DayTimeline
                tasks={dayTasks}
                showWorkspace={showWorkspace}
                emptyText={
                  isToday
                    ? focusTask && dueBucket(focusTask.due_date, timeZone) === 'today'
                      ? 'Rien d’autre de calé aujourd’hui.'
                      : 'Rien de calé à une heure précise aujourd’hui.'
                    : 'Rien de prévu ce jour-là. « Planifier » sur une tâche sans date la place au premier créneau libre.'
                }
              />
            </Section>

            <View style={styles.block}>
              <View style={styles.blockHead}>
                <Text variant="label" tone="subtle">
                  {undated.length > 0 ? `À faire, sans date · ${undated.length}` : 'À faire, sans date'}
                </Text>
                {undated.length > UNDATED_MAX && (
                  <Pressable accessibilityRole="button" onPress={() => router.navigate('/taches')} hitSlop={8}>
                    <Text variant="calloutStrong" tone="muted">
                      Tout voir
                    </Text>
                  </Pressable>
                )}
              </View>
              {undated.length === 0 ? (
                <EmptyLine
                  title="Rien en vrac"
                  text="Une chose à faire sans date précise (« acheter des ampoules ») atterrit ici. Tu la coches quand c’est fait, ou tu la planifies d’un geste."
                />
              ) : (
                <UndatedList tasks={undated} showWorkspace={showWorkspace} max={UNDATED_MAX} />
              )}
            </View>

            <View style={styles.block}>
              <View style={styles.blockHead}>
                <Text variant="label" tone="subtle">
                  Objectifs
                </Text>
                <Pressable accessibilityRole="button" onPress={() => router.push('/objective/new')} hitSlop={8}>
                  <Text variant="calloutStrong" tone="muted">
                    + Objectif
                  </Text>
                </Pressable>
              </View>
              {visibleObjectives.length === 0 ? (
                <EmptyLine
                  title="Aucun objectif"
                  text="Un chiffre et une échéance (ex. 20 rendez-vous prospects d’ici fin janvier) : tu sais chaque jour si tu tiens le rythme."
                />
              ) : (
                <View style={styles.tiles}>
                  {visibleObjectives.map((o) => (
                    <ObjectiveTile key={o.id} objective={o} timeZone={timeZone} />
                  ))}
                </View>
              )}
            </View>

            <View style={[styles.links, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <LinkRow icon="list-outline" label="Toutes les tâches" count={visible.length > 0 ? String(visible.length) : undefined} onPress={() => router.navigate('/taches')} />
              <Separator inset={space.lg} />
              <LinkRow icon="document-text-outline" label="Tes notes" onPress={() => router.push('/notes')} />
              {stuck > 0 && (
                <>
                  <Separator inset={space.lg} />
                  <LinkRow icon="file-tray-outline" label="À trancher (repoussées 3×)" count={String(stuck)} danger onPress={() => router.navigate('/revue')} />
                </>
              )}
            </View>
          </FadeSwap>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function weekTitle(offset: number, monday: Date, timeZone: string): string {
  if (offset === 0) return 'Cette semaine';
  if (offset === 1) return 'Semaine prochaine';
  if (offset === -1) return 'Semaine dernière';
  const d = new Intl.DateTimeFormat('fr-FR', { timeZone, day: 'numeric', month: 'long' }).format(monday);
  return `Semaine du ${d}`;
}

function EmptyToday({ hasTasks, filter }: { hasTasks: boolean; filter: WorkspaceFilter }) {
  const { colors } = useTheme();
  const scoped = filter !== 'all';
  return (
    <View style={[styles.emptyFocus, { borderColor: scoped ? scopeColor(colors, filter) : colors.border, backgroundColor: colors.surface }]}>
      <Text style={[type.headline, { color: colors.text }]}>
        {hasTasks
          ? `Rien d’urgent ${scoped ? `côté ${workspaceLabels[filter]}` : 'dans cet espace'}`
          : `Rien de prévu aujourd’hui${scoped ? ` côté ${workspaceLabels[filter]}` : ''}`}
      </Text>
      <Text tone="muted" variant="callout">
        {hasTasks && filter !== 'all'
          ? 'Choisis « Tout » pour voir les autres espaces.'
          : 'Touche « Capturer » en bas et écris (ou dicte) ce que tu as en tête : l’IA en fait des tâches datées.'}
      </Text>
    </View>
  );
}

function LinkRow({ icon, label, count, danger = false, onPress }: { icon: 'list-outline' | 'file-tray-outline' | 'document-text-outline'; label: string; count?: string; danger?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <PressableScale accessibilityRole="button" onPress={onPress} scale={0.98} style={styles.linkRow}>
      <Ionicons name={icon} size={18} color={danger ? colors.danger : colors.textMuted} />
      <Text variant="calloutStrong" style={styles.flex} numberOfLines={1}>
        {label}
      </Text>
      {count && (
        <Text variant="caption" style={{ color: danger ? colors.danger : colors.textSubtle, fontFamily: 'Inter_600SemiBold' }}>
          {count}
        </Text>
      )}
      <Ionicons name="chevron-forward" size={16} color={colors.textSubtle} />
    </PressableScale>
  );
}

/** Objectifs en retard d'abord : ce sont eux qui méritent une place dans la grille. */
function byUrgency(objectives: Objective[], timeZone: string): Objective[] {
  const today = todayIso(timeZone);
  const rank = { behind: 0, on_track: 1, ahead: 2, no_deadline: 3, done: 4 } as const;
  return [...objectives].sort((a, b) => rank[computePace(a, today).status] - rank[computePace(b, today).status]);
}

function TaskList({ tasks, focusFirst = false, showWorkspace, dense = true }: { tasks: Task[]; focusFirst?: boolean; showWorkspace: boolean; dense?: boolean }) {
  return (
    <>
      {tasks.map((t, i) => (
        <Fragment key={t.id}>
          {i > 0 && <Separator />}
          <TaskRow task={t} focus={focusFirst && i === 0} showWorkspace={showWorkspace} dense={dense} />
        </Fragment>
      ))}
    </>
  );
}

/** Semaine en cours : terminées, écart à la semaine dernière, 8 dernières semaines. */
function WeekPanel() {
  const { filter } = useData();
  const { summary, weeks } = useSummary('week', filter === 'all' ? null : filter);
  const { colors } = useTheme();
  const done = summary?.done_count ?? 0;
  const delta = done - (summary?.done_prev_count ?? 0);
  return (
    <Panel title="Cette semaine" actionLabel="Résumé →" onAction={() => router.navigate('/resume')}>
      <View style={styles.kpi}>
        <Text style={[type.stat, { color: colors.text }]}>{done}</Text>
        <Text variant="caption" tone="muted">
          terminée{done > 1 ? 's' : ''}
          {summary ? (
            <Text variant="caption" style={{ color: delta > 0 ? colors.success : delta < 0 ? colors.danger : colors.textMuted }}>
              {'  '}
              {delta > 0 ? '+' : ''}
              {delta} vs sem. dernière
            </Text>
          ) : null}
        </Text>
      </View>
      {/* L'ambre de l'écran est déjà sur la première priorité. */}
      <WeeklyBars weeks={weeks} height={88} highlightLast={false} sparseAxis color={scopeColor(colors, filter)} />
    </Panel>
  );
}

/** Tâches qui traînent (repoussées 2 fois ou plus) : l'entrée vers la revue. */
function LingeringPanel({ tasks }: { tasks: Task[] }) {
  const lingering = tasks.filter((t) => t.postpone_count >= 2).sort((a, b) => b.postpone_count - a.postpone_count);
  return (
    <Panel title="Ce qui traîne" meta={lingering.length ? String(lingering.length) : undefined} actionLabel="Revue →" onAction={() => router.push('/revue')}>
      {lingering.length === 0 ? (
        <Text variant="caption" tone="subtle">
          Rien ne traîne : aucune tâche repoussée deux fois ou plus.
        </Text>
      ) : (
        <View style={styles.lingering}>
          {lingering.slice(0, 5).map((t) => (
            <Pressable
              key={t.id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/task/[id]', params: { id: t.id } })}
              style={({ pressed }) => [styles.lingerRow, { opacity: pressed ? 0.6 : 1 }]}
            >
              <Text variant="callout" numberOfLines={1} style={styles.flex}>
                {t.title}
              </Text>
              <Text variant="micro" tone="subtle">
                {t.postpone_count}×
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </Panel>
  );
}

function Stat({ label, tone }: { label: string; tone?: 'danger' }) {
  const { colors } = useTheme();
  const color = tone === 'danger' ? colors.danger : colors.textMuted;
  return (
    <View style={[styles.stat, { borderColor: tone === 'danger' ? colors.dangerSoft : colors.border, backgroundColor: tone === 'danger' ? colors.dangerSoft : 'transparent' }]}>
      {tone === 'danger' && <View style={[styles.statDot, { backgroundColor: color }]} />}
      <Text style={[type.rowMeta, { color }]}>{label}</Text>
    </View>
  );
}

function EmptyLine({ title, text }: { title: string; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      <Text style={[type.blockTitle, { color: colors.textMuted }]}>{title}</Text>
      <Text tone="subtle" style={type.rowMeta}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loader: { marginTop: space.xxl },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.md },
  headerText: { flex: 1, gap: 2 },
  headerStats: { flexDirection: 'row', gap: space.sm, paddingBottom: 4 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, height: 24 },
  statDot: { width: 6, height: 6, borderRadius: 3 },
  // Grand écran
  wideScroll: { paddingHorizontal: space.xxl + 8, paddingTop: space.xxl, paddingBottom: space.xxxl },
  wideColumn: { width: '100%', maxWidth: 1240, alignSelf: 'center', gap: space.xl },
  block: { gap: space.md },
  blockHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  link: { fontWeight: '600' },
  cards: { flexDirection: 'row', gap: space.lg, flexWrap: 'wrap' },
  bento: { flexDirection: 'row', gap: space.lg, alignItems: 'flex-start' },
  main: { flex: 2, gap: space.lg, minWidth: 0 },
  aside: { flex: 1, gap: space.lg, minWidth: 280, maxWidth: 400 },
  kpi: { gap: 2, marginBottom: space.md },
  lingering: { gap: space.xs },
  lingerRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 4 },
  // Téléphone
  narrowScroll: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: 120 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  links: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, minHeight: 52 },
  emptyFocus: { borderRadius: radius.xl, borderWidth: 1, borderStyle: 'dashed', padding: space.lg, gap: space.xs },
  narrowColumn: { width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center', gap: space.xl },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.lg, borderWidth: 1, padding: space.md },
  empty: { paddingHorizontal: space.lg, paddingVertical: space.xl, gap: space.xs },
});
