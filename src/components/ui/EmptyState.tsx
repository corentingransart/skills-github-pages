import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, space, useTheme } from '@/theme';

import { Text } from './Text';

export type EmptyStateProps = {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  /** Sans bordure, pour un état vide placé dans une Card. */
  bare?: boolean;
};

export function EmptyState({ icon, title, description, action, bare = false }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, bare ? styles.bare : { borderColor: colors.border }]}>
      {icon && <View style={[styles.icon, { backgroundColor: colors.neutralSoft }]}>{icon}</View>}
      <Text variant="headline" style={styles.center}>
        {title}
      </Text>
      <Text tone="muted" style={styles.center}>
        {description}
      </Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.xxl,
    paddingHorizontal: space.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  bare: { borderWidth: 0, paddingVertical: space.xl },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: space.xs },
  center: { textAlign: 'center' },
});
