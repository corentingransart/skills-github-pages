import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Toast } from '@/components/ui';
import { useData } from '@/features/data/DataProvider';
import { fonts, useTheme } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'index', title: 'Aujourd’hui', icon: 'today-outline', iconActive: 'today' },
  { name: 'capture', title: 'Capture', icon: 'create-outline', iconActive: 'create' },
  { name: 'resume', title: 'Résumé', icon: 'stats-chart-outline', iconActive: 'stats-chart' },
  { name: 'revue', title: 'Revue', icon: 'file-tray-outline', iconActive: 'file-tray' },
];

export default function TabsLayout() {
  const { colors } = useTheme();
  const { toast } = useData();
  const insets = useSafeAreaInsets();
  // Grand écran (web desktop) : barre latérale au lieu de la barre du bas.
  const wide = useWindowDimensions().width >= 1024;

  return (
    <View style={styles.root}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.text,
          tabBarInactiveTintColor: colors.textSubtle,
          tabBarActiveBackgroundColor: wide ? colors.neutralSoft : undefined,
          tabBarPosition: wide ? 'left' : 'bottom',
          tabBarVariant: wide ? 'material' : 'uikit',
          tabBarStyle: wide
            ? { backgroundColor: colors.background, borderRightColor: colors.border, minWidth: 220, paddingTop: 24, paddingHorizontal: 8 }
            : {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
                // Sur le web, la hauteur iOS par défaut (49) coupe les libellés.
                ...(Platform.OS === 'web' ? { height: 60 } : null),
              },
          tabBarItemStyle: wide ? { borderRadius: 10, marginVertical: 2 } : undefined,
          tabBarLabelStyle: wide ? { fontSize: 15, fontFamily: fonts.medium } : { fontSize: 11, fontFamily: fonts.medium },
        }}
      >
        {TABS.map((t) => (
          <Tabs.Screen
            key={t.name}
            name={t.name}
            options={{
              title: t.title,
              tabBarIcon: ({ color, focused }) => (
                <Ionicons name={focused ? t.iconActive : t.icon} color={String(color)} size={wide ? 20 : 24} />
              ),
            }}
          />
        ))}
      </Tabs>
      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          actionLabel={toast.undo ? 'Annuler' : undefined}
          onAction={toast.undo}
          bottom={wide ? 24 : insets.bottom + (Platform.OS === 'web' ? 72 : 60)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
