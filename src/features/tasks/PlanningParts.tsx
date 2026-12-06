import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PressableScale, Separator, Text } from '@/components/ui';
import { tapFeedback } from '@/lib/feedback';
import { radius, space, type, useTheme, workspaceColor } from '@/theme';

import { useData } from '../data/DataProvider';
import type { Task } from '../data/types';
import { humanError } from '../feedback/status';
import { freeSlot, hourLabel, slotLabel, type PlanDay } from './planning';
import { TaskRow } from './TaskRow';

/** Bande de la semaine (L → D) : un point sous chaque jour chargé, toucher un jour l'affiche. */
export function WeekStrip({
  days,
  selected,
  counts,
  tint,
  onSelect,
  onShift,
  title,
}: {
  days: PlanDay[];
  selected: string;
  counts: Map<string, number>;
  tint: string;
  onSelect: (iso: string) => void;
  onShift: (delta: number) => void;
  title: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.strip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.stripHead}>
        <Pressable accessibilityRole="button" accessibilityLabel="Semaine précédente" hitSlop={10} onPress={() => onShift(-1)}>
          <Ionicons name="chevron-back" size={18} color={colors.textMuted} />
        </Pressable>
        <Text variant="calloutStrong" tone="muted">
          {title}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Semaine suivante" hitSlop={10} onPress={() => onShift(1)}>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Pressable>
      </View>
      <View style={styles.days}>
        {days.map((d) => {
          const active = d.iso === selected;
          const n = counts.get(d.iso) ?? 0;
          return (
            <Pressable
              key={d.iso}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${d.letter} ${d.day}${n ? `, ${n} tâche${n > 1 ? 's' : ''}` : ''}`}
              onPress={() => {
                tapFeedback();
                onSelect(d.iso);
              }}
              style={styles.day}
            >
              <Text variant="caption" tone={active ? undefined : 'subtle'}>
                {d.letter}
              </Text>
              <View
                style={[
                  styles.dayNum,
                  active && { backgroundColor: colors.text },
                  !active && d.isToday && { borderWidth: 1.5, borderColor: colors.textMuted },
                ]}
              >
                <Text variant="calloutStrong" style={{ color: active ? colors.background : colors.text }}>
                  {d.day}
                </Text>
              </View>
              <View style={[styles.dayDot, { backgroundColor: n ? tint : 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Frise du jour : l'heure à gauche, la tâche à droite. */
export function DayTimeline({ tasks, showWorkspace, emptyText }: { tasks: Task[]; showWorkspace: boolean; emptyText: string }) {
  const { colors } = useTheme();
  const { timeZone } = useData();
  if (tasks.length === 0) {
    return (
      <Text variant="callout" tone="subtle" style={styles.emptyDay}>
        {emptyText}
      </Text>
    );
  }
  return (
    <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {tasks.map((t, i) => (
        <Fragment key={t.id}>
          {i > 0 && <Separator inset={64} />}
          <View style={styles.slot}>
            <View style={styles.hourCol}>
              <Text variant="calloutStrong" style={{ color: colors.text, fontVariant: ['tabular-nums'] }}>
                {hourLabel(t.due_date!, timeZone)}
              </Text>
              <View style={[styles.hourBar, { backgroundColor: workspaceColor(colors, t.workspace) }]} />
            </View>
            <View style={styles.flex}>
              <TaskRow task={t} showWorkspace={showWorkspace} hideDue />
            </View>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

/** La to-do en vrac : on coche directement, ou « Planifier » propose le prochain créneau libre. */
export function UndatedList({ tasks, showWorkspace, max = 8 }: { tasks: Task[]; showWorkspace: boolean; max?: number }) {
  const { colors } = useTheme();
  const { tasks: all, timeZone, updateTask, showToast } = useData();

  async function plan(t: Task) {
    tapFeedback();
    const now = new Date();
    const slot = freeSlot(all, now, timeZone);
    try {
      await updateTask(t.id, { due_date: slot.toISOString() });
      showToast(`Planifiée ${slotLabel(slot, now, timeZone)}. Touche-la pour changer l’heure.`);
    } catch (e) {
      showToast(humanError(e, 'save'));
    }
  }

  return (
    <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {tasks.slice(0, max).map((t, i) => (
        <Fragment key={t.id}>
          {i > 0 && <Separator inset={space.lg} />}
          <View style={styles.undated}>
            <View style={styles.flex}>
              <TaskRow task={t} showWorkspace={showWorkspace} hideDateAction />
            </View>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={`Planifier : ${t.title}`}
              onPress={() => void plan(t)}
              style={[styles.planBtn, { borderColor: colors.borderStrong }]}
            >
              <Ionicons name="calendar-outline" size={14} color={colors.text} />
              <Text variant="caption" style={{ color: colors.text, fontFamily: 'Inter_600SemiBold' }}>
                Planifier
              </Text>
            </PressableScale>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  strip: { borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, paddingVertical: space.md, paddingHorizontal: space.sm, gap: space.sm },
  stripHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.sm },
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 2 },
  dayNum: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  dayDot: { width: 5, height: 5, borderRadius: 3 },
  box: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  slot: { flexDirection: 'row', alignItems: 'stretch' },
  hourCol: { width: 64, paddingLeft: space.lg, paddingTop: space.md + 2, flexDirection: 'row', gap: 6 },
  hourBar: { width: 3, borderRadius: 2, marginVertical: 2, height: 18 },
  undated: { flexDirection: 'row', alignItems: 'center', paddingRight: space.md },
  planBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, height: 30 },
  emptyDay: { ...type.rowMeta, paddingHorizontal: space.xs },
});
