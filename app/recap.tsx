import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { MiniBars, Ring } from '@/components/charts';
import { AnimatedNumber, Button, Screen, Text } from '@/components/ui';
import { filterByWorkspace, useData } from '@/features/data/DataProvider';
import { todayIso } from '@/features/objectives/ObjectiveRow';
import { computePace } from '@/features/objectives/pace';
import { recapLines } from '@/features/summary/insights';
import { useSummary } from '@/features/summary/useSummary';
import { radius, scopeColor, scopeInk, space, type, useTheme, workspaceColor, workspaceLabels, type Workspace } from '@/theme';

const SPACES: Workspace[] = ['pro', 'perso', 'partage'];

/**
 * Récap de la semaine : le bilan en 30 secondes (chiffres + phrases), ouvert depuis le Résumé
 * ou depuis la notification du dimanche soir.
 */
export default function RecapScreen() {
  const { colors } = useTheme();
  const { filter, objectives, tasks, timeZone } = useData();
  const workspace = filter === 'all' ? null : filter;
  const { summary, weeks } = useSummary('week', workspace);
  const tint = scopeColor(colors, filter);
  const today = todayIso(timeZone);
  const visibleObjectives = filterByWorkspace(objectives, filter);
  const behind = visibleObjectives.filter((o) => computePace(o, today).status === 'behind').map((o) => o.title);
  const lingering = filterByWorkspace(tasks, filter).filter((t) => t.postpone_count >= 3).length;

  const lines = summary
    ? recapLines({
        done: summary.done_count,
        donePrev: summary.done_prev_count,
        deadlines: summary.deadlines,
        heatmap: summary.heatmap,
        objectivesBehind: behind,
        objectivesTotal: visibleObjectives.length,
        lingering,
        seed: Math.floor(Date.now() / 604_800_000),
      })
    : [];

  return (
    <Screen edges={[]} eyebrow={workspace ? workspaceLabels[workspace] : 'Tous les espaces'} title="Ta semaine">
      {summary && (
        <>
          <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ring
              progress={summary.done_count / Math.max(1, summary.done_prev_count)}
              color={workspace ? tint : undefined}
              segments={workspace ? undefined : SPACES.map((w) => ({ value: summary.split[w] ?? 0, color: workspaceColor(colors, w) }))}
              trackColor={undefined}
              size={112}
              stroke={16}
            >
              <AnimatedNumber value={summary.done_count} style={[type.title, { color: scopeInk(colors, filter) }]} />
            </Ring>
            <View style={styles.flex}>
              <Text variant="headline">tâches terminées</Text>
              <Text variant="caption" tone="muted">
                {summary.done_prev_count} la semaine dernière
              </Text>
              <View style={styles.bars}>
                <MiniBars values={weeks.map((w) => w.count)} color={tint} height={40} />
              </View>
            </View>
          </View>

          <View style={styles.lines}>
            {lines.map((l, i) => (
              <View key={i} style={styles.line}>
                <View style={[styles.bullet, { backgroundColor: i === 0 ? tint : colors.borderStrong }]} />
                <Text style={styles.flex}>{l}</Text>
              </View>
            ))}
          </View>

          <View style={[styles.next, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.nextHead}>
              <Ionicons name="arrow-forward-circle-outline" size={18} color={colors.textMuted} />
              <Text variant="calloutStrong">La semaine prochaine</Text>
            </View>
            <Text tone="muted" variant="callout">
              Vide ta tête maintenant : note tout ce qui t’attend, l’IA le date et le classe.
            </Text>
            <Button label="Préparer ma semaine" onPress={() => router.navigate('/capture')} />
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.lg, borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, padding: space.lg },
  bars: { marginTop: space.sm },
  lines: { gap: space.md },
  line: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  bullet: { width: 8, height: 8, borderRadius: 4, marginTop: 8 },
  next: { borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, padding: space.lg, gap: space.md },
  nextHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
