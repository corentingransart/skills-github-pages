import Ionicons from '@expo/vector-icons/Ionicons';
import { router, usePathname, type Href } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Logo } from '@/components/brand/Logo';
import { Text } from '@/components/ui';
import { isFocused, isHovered, webTransition } from '@/components/ui/hover';
import { useAuth } from '@/features/auth';
import { useData, type WorkspaceFilter } from '@/features/data/DataProvider';
import { radius, scopeColor, scopeInk, scopeSoft, space, type, useTheme } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

export const NAV: { href: Href; path: string; label: string; icon: IconName; iconActive: IconName }[] = [
  { href: '/', path: '/', label: 'Planning', icon: 'calendar-outline', iconActive: 'calendar' },
  { href: '/capture', path: '/capture', label: 'Capture', icon: 'create-outline', iconActive: 'create' },
  { href: '/resume', path: '/resume', label: 'Résumé', icon: 'stats-chart-outline', iconActive: 'stats-chart' },
  { href: '/taches', path: '/taches', label: 'Toutes les tâches', icon: 'list-outline', iconActive: 'list' },
  { href: '/revue', path: '/revue', label: 'À trancher', icon: 'file-tray-outline', iconActive: 'file-tray' },
];

const SPACES: { value: WorkspaceFilter; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'pro', label: 'Pro' },
  { value: 'perso', label: 'Perso' },
  { value: 'partage', label: 'Partagé' },
];

/** Barre latérale du grand écran : logo, navigation, filtre d'espace (commun à tous les écrans), réglages. */
export function Sidebar() {
  const { colors } = useTheme();
  const pathname = usePathname();
  const { tasks, filter, setFilter } = useData();
  const { session, preview } = useAuth();
  const revueCount = tasks.filter((t) => t.postpone_count >= 3).length;
  const counts: Record<WorkspaceFilter, number> = {
    all: tasks.length,
    pro: tasks.filter((t) => t.workspace === 'pro').length,
    perso: tasks.filter((t) => t.workspace === 'perso').length,
    partage: tasks.filter((t) => t.workspace === 'partage').length,
  };
  const account = session?.user.email ?? (preview ? 'Mode aperçu' : '');

  return (
    <View role="navigation" aria-label="Navigation principale" style={[styles.root, { backgroundColor: colors.background, borderRightColor: colors.border }]}>
      <View style={styles.logo}>
        <Logo />
      </View>

      <View style={styles.group}>
        {NAV.map((item) => {
          const active = item.path === '/' ? pathname === '/' : pathname.startsWith(item.path);
          return (
            <Item
              key={item.path}
              label={item.label}
              icon={<Ionicons name={active ? item.iconActive : item.icon} size={16} color={active ? colors.text : colors.textMuted} />}
              active={active}
              count={item.path === '/revue' && revueCount > 0 ? revueCount : undefined}
              onPress={() => router.navigate(item.href)}
            />
          );
        })}
      </View>

      <View style={styles.group}>
        <Text variant="label" tone="subtle" style={styles.groupTitle}>
          Espaces
        </Text>
        {SPACES.map((s) => (
          <Item
            key={s.value}
            label={s.label}
            icon={<View style={[styles.dot, { backgroundColor: scopeColor(colors, s.value) }]} />}
            active={filter === s.value}
            tint={scopeInk(colors, s.value)}
            tintSoft={scopeSoft(colors, s.value)}
            role="button"
            count={counts[s.value]}
            onPress={() => setFilter(s.value)}
          />
        ))}
      </View>

      <View style={styles.bottom}>
        <Item
          label="Réglages"
          icon={<Ionicons name="settings-outline" size={16} color={colors.textMuted} />}
          active={false}
          onPress={() => router.push('/settings')}
        />
        {account ? (
          <Text variant="caption" tone="subtle" numberOfLines={1} style={styles.account}>
            {account}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function Item({
  label,
  icon,
  active,
  count,
  onPress,
  role = 'link',
  tint,
  tintSoft,
}: {
  role?: 'link' | 'button';
  /** Couleur de l'espace : texte et fond teinté quand il est sélectionné. */
  tint?: string;
  tintSoft?: string;
  label: string;
  icon: ReactNode;
  active: boolean;
  count?: number;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={role === 'link' ? { selected: active } : undefined}
      aria-current={role === 'link' && active ? 'page' : undefined}
      aria-pressed={role === 'button' ? active : undefined}
      onPress={onPress}
      style={(state) => [
        styles.item,
        webTransition,
        {
          backgroundColor: active ? (tintSoft ?? colors.surfaceRaised) : isHovered(state) ? colors.surface : 'transparent',
          borderColor: isFocused(state) ? colors.focusRing : 'transparent',
          opacity: state.pressed ? 0.7 : 1,
        },
      ]}
    >
      <View style={styles.icon}>{icon}</View>
      <Text style={[type.row, styles.label, { color: active ? (tint ?? colors.text) : colors.textMuted }, active && styles.labelActive]} numberOfLines={1}>
        {label}
      </Text>
      {count !== undefined && (
        <Text variant="micro" tone="subtle">
          {count}
        </Text>
      )}
    </Pressable>
  );
}

export const SIDEBAR_WIDTH = 232;

const styles = StyleSheet.create({
  root: { width: SIDEBAR_WIDTH, borderRightWidth: 1, paddingHorizontal: space.md, paddingTop: space.xl, paddingBottom: space.lg, gap: space.xl },
  logo: { paddingHorizontal: space.sm, paddingBottom: space.xs },
  group: { gap: 2 },
  groupTitle: { paddingHorizontal: space.sm, paddingBottom: space.xs, fontSize: 11 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 32, paddingHorizontal: space.sm, borderRadius: radius.sm, borderWidth: 1 },
  icon: { width: 18, alignItems: 'center' },
  label: { flex: 1 },
  labelActive: { fontFamily: 'Inter_500Medium' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  bottom: { marginTop: 'auto', gap: space.xs },
  account: { paddingHorizontal: space.sm },
});
