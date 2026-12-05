import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { radius, space, useTheme } from '@/theme';

import { Text } from './Text';

export type CardProps = ViewProps & {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  padded?: boolean;
};

export function Card({ title, subtitle, action, padded = true, style, children, ...rest }: CardProps) {
  const { colors, scheme } = useTheme();
  return (
    <View
      style={[
        styles.card,
        padded && styles.padded,
        { backgroundColor: colors.surface, borderColor: colors.border },
        scheme === 'light' && styles.shadow,
        style,
      ]}
      {...rest}
    >
      {(title || action) && (
        <View style={styles.header}>
          <View style={styles.headerText}>
            {title && <Text variant="headline">{title}</Text>}
            {subtitle && (
              <Text variant="caption" tone="muted">
                {subtitle}
              </Text>
            )}
          </View>
          {action}
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: space.md,
  },
  padded: { padding: space.lg },
  shadow: {
    shadowColor: '#0E0E12',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.md },
  headerText: { flex: 1, gap: space.xxs },
});
