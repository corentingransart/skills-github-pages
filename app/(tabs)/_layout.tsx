import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import { fonts, useTheme } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'index', title: 'Cockpit', icon: 'speedometer-outline', iconActive: 'speedometer' },
  { name: 'capture', title: 'Capture', icon: 'add-circle-outline', iconActive: 'add-circle' },
  { name: 'resume', title: 'Résumé', icon: 'bar-chart-outline', iconActive: 'bar-chart' },
  { name: 'revue', title: 'Revue', icon: 'refresh-circle-outline', iconActive: 'refresh-circle' },
];

export default function TabsLayout() {
  const { colors } = useTheme();
  // Grand écran (web desktop) : barre latérale au lieu de la barre du bas.
  const wide = useWindowDimensions().width >= 1024;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarActiveBackgroundColor: wide ? colors.neutralSoft : undefined,
        tabBarPosition: wide ? 'left' : 'bottom',
        tabBarVariant: wide ? 'material' : 'uikit',
        tabBarStyle: wide
          ? { backgroundColor: colors.surface, borderRightColor: colors.border, minWidth: 200, paddingTop: 24 }
          : {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              // Sur le web, la hauteur iOS par défaut (49) coupe les libellés.
              ...(Platform.OS === 'web' ? { height: 60 } : null),
            },
        tabBarLabelStyle: { fontSize: 11, fontFamily: fonts.semibold },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, focused, size }) => (
              <Ionicons name={focused ? t.iconActive : t.icon} color={String(color)} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
