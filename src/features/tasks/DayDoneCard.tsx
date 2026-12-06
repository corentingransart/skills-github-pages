import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { radius, space, type, useTheme, workspaceLabels } from '@/theme';

import { useData } from '../data/DataProvider';
import { dayDoneLine } from '../feedback/messages';
import { todayIso } from '../objectives/ObjectiveRow';

/**
 * Point d'arrêt positif : plus rien d'urgent aujourd'hui.
 * Volontairement sans bouton : Fokaly ne pousse pas à enchaîner (pas de « puits sans fond »).
 */
export function DayDoneCard() {
  const { colors } = useTheme();
  const { doneToday, timeZone, filter } = useData();
  const seed = Number(todayIso(timeZone).replaceAll('-', ''));
  const closed = doneToday > 0;
  return (
    <View
      accessibilityRole="summary"
      style={[styles.card, { backgroundColor: colors.surfaceRaised, borderColor: closed ? colors.successSoft : colors.border }]}
    >
      <View style={[styles.icon, { backgroundColor: colors.successSoft }]}>
        <Ionicons name={closed ? 'checkmark-done' : 'sunny-outline'} size={22} color={colors.success} />
      </View>
      <Text style={[type.title, { color: colors.text }]}>{closed ? 'Journée bouclée' : `Rien d’urgent aujourd’hui${filter !== 'all' ? ` côté ${workspaceLabels[filter]}` : ''}`}</Text>
      <Text tone="muted" variant="callout">
        {closed ? `${doneToday} tâche${doneToday > 1 ? 's' : ''} faite${doneToday > 1 ? 's' : ''} aujourd’hui. ` : ''}
        {dayDoneLine(doneToday, seed)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, borderWidth: 1, padding: space.lg, gap: space.sm },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: space.xs },
});
