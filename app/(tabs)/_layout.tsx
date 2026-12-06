import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sidebar } from '@/components/layout/Sidebar';
import { Text, Toast } from '@/components/ui';
import { useData } from '@/features/data/DataProvider';
import { useNotificationsRuntime } from '@/features/notifications/notifications';
import { todayPriorities } from '@/features/tasks/sort';
import { tapFeedback } from '@/lib/feedback';
import { fonts, radius, scopeColor, scopeSoft, useTheme } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Barre flottante : hauteur et marge, réutilisées par les écrans pour ne rien cacher sous la barre. */
export const TAB_BAR_HEIGHT = 64;

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'index', title: 'Planning', icon: 'calendar-outline', iconActive: 'calendar' },
  { name: 'resume', title: 'Résumé', icon: 'stats-chart-outline', iconActive: 'stats-chart' },
];

/**
 * Trois entrées seulement : Aujourd'hui, le gros bouton Capture au centre (l'action principale, au pouce),
 * et Résumé. La Revue et la liste complète des tâches restent des écrans, ouverts depuis Aujourd'hui et Résumé.
 */
export default function TabsLayout() {
  const { colors, scheme } = useTheme();
  const { toast, filter, tasks, timeZone, ready } = useData();
  const priorities = todayPriorities(tasks, timeZone);
  // Rappels du matin à jour avec la vraie tâche focus ; ouverture du bon écran au toucher d'une notification.
  useNotificationsRuntime({ timeZone, focusTitle: priorities[0]?.title ?? null, priorities: priorities.length }, ready);
  const insets = useSafeAreaInsets();
  // Grand écran (web desktop) : barre latérale maison (logo, espaces) au lieu de la barre du bas.
  const wide = useWindowDimensions().width >= 1024;
  // L'onglet actif prend la couleur de l'espace choisi : le changement d'espace se voit partout.
  const tint = scopeColor(colors, filter);
  const barBottom = Math.max(insets.bottom, 12);

  return (
    <View style={[styles.root, wide && styles.row]}>
      {wide && <Sidebar />}
      <Tabs
        screenListeners={{ tabPress: () => tapFeedback() }}
        screenOptions={{
          headerShown: false,
          // Passage d'un onglet à l'autre : léger glissé + fondu.
          animation: 'shift',
          tabBarActiveTintColor: tint,
          tabBarInactiveTintColor: colors.textMuted,
          // Barre flottante en pilule, comme Fitness : le contenu défile dessous.
          tabBarStyle: wide
            ? { display: 'none' }
            : {
                position: 'absolute',
                marginHorizontal: 24,
                bottom: barBottom,
                height: TAB_BAR_HEIGHT,
                paddingBottom: 0,
                paddingTop: 0,
                paddingHorizontal: 6,
                borderRadius: radius.pill,
                borderTopWidth: 1,
                borderWidth: 1,
                borderColor: colors.border,
                borderTopColor: colors.border,
                backgroundColor: scheme === 'dark' ? 'rgba(26, 28, 32, 0.92)' : 'rgba(255, 255, 255, 0.94)',
                shadowColor: '#000',
                shadowOpacity: scheme === 'dark' ? 0.45 : 0.12,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: 8 },
                elevation: 8,
                ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' } as object) : null),
              },
          tabBarItemStyle: { borderRadius: radius.pill, overflow: 'hidden', marginVertical: 6, marginHorizontal: 2 },
          tabBarActiveBackgroundColor: scopeSoft(colors, filter),
          tabBarLabelStyle: { fontSize: 11, fontFamily: fonts.medium },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: TABS[0]!.title,
            tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? TABS[0]!.iconActive : TABS[0]!.icon} color={String(color)} size={23} />,
          }}
        />
        <Tabs.Screen
          name="capture"
          options={{
            title: 'Capture',
            tabBarButton: ({ onPress, accessibilityState }) => (
              <CaptureButton active={Boolean(accessibilityState?.selected)} onPress={(e) => onPress?.(e as never)} />
            ),
          }}
        />
        <Tabs.Screen
          name="resume"
          options={{
            title: TABS[1]!.title,
            tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? TABS[1]!.iconActive : TABS[1]!.icon} color={String(color)} size={23} />,
          }}
        />
        {/* Écrans sans onglet : ouverts depuis Aujourd'hui (toutes les tâches) et Résumé (revue, récap). */}
        {/* `href: null` rend l'écran inaccessible depuis SDK 58 (redirection) : on masque seulement le bouton. */}
        <Tabs.Screen name="revue" options={{ title: 'Revue', tabBarButton: () => null, tabBarItemStyle: { display: 'none' } }} />
        <Tabs.Screen name="taches" options={{ title: 'Toutes les tâches', tabBarButton: () => null, tabBarItemStyle: { display: 'none' } }} />
      </Tabs>
      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          actionLabel={toast.undo ? 'Annuler' : undefined}
          onAction={toast.undo}
          bottom={wide ? 24 : barBottom + TAB_BAR_HEIGHT + 12}
        />
      )}
    </View>
  );
}

/** Gros bouton rond au centre de la barre : écrire ou dicter, tout de suite. Bouton principal neutre (texte inversé). */
function CaptureButton({ active, onPress }: { active: boolean; onPress: (e: unknown) => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.captureSlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Capturer : écrire ou dicter une note"
        accessibilityState={{ selected: active }}
        onPress={(e) => {
          tapFeedback();
          onPress(e);
        }}
        hitSlop={6}
        style={({ pressed }) => [
          styles.capture,
          {
            backgroundColor: colors.text,
            transform: [{ scale: pressed ? 0.92 : 1 }],
            shadowColor: '#000',
          },
        ]}
      >
        <Ionicons name={active ? 'create' : 'add'} size={22} color={colors.background} />
        <Text style={[styles.captureLabel, { color: colors.background }]}>Capturer</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  row: { flexDirection: 'row' },
  captureSlot: { flex: 1.3, alignItems: 'center', justifyContent: 'center' },
  capture: {
    flexDirection: 'row',
    gap: 4,
    paddingLeft: 12,
    paddingRight: 16,
    height: 46,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  captureLabel: { fontSize: 15, fontFamily: fonts.semibold, lineHeight: 20 },
});
